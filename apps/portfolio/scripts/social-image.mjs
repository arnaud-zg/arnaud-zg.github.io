// pnpm --filter portfolio social:image
// Draws public/social.jpg, what a shared link shows: the top of the built home page, in Chrome, at
// the size site.image names. Run it after a build, when the hero, the name or the role changed.
// CHROME_PATH names Chrome when it is not where macOS installs it.
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";

import config from "../portfolio.config.ts";

const CHROME =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const dist = path.resolve(import.meta.dirname, "../dist");
const out = path.resolve(import.meta.dirname, "../public/social.jpg");
const { width, height } = config.site.image;
// A picture has nothing to press: the menu, the profiles and the scroll cue stay out.
const STILL = `.masthead, .skip, .hero .socials, .scroll-cue, .flock, dialog { display: none !important }
  .hero { height: ${height}px !important; min-height: 0 !important }
  .hero::after { display: none }
  .hero .credit { color: var(--on-photo-lo) !important }
  .hero-copy { top: 50% !important; translate: 0 -50% }`;
const TYPES = { ".html": "text/html", ".svg": "image/svg+xml", ".avif": "image/avif" };

const server = http
  .createServer((request, response) => {
    const { pathname } = new URL(request.url, "http://localhost");
    const file = path.join(dist, pathname === "/" ? "index.html" : pathname);
    if (!file.startsWith(dist) || !fs.existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "" });
    response.end(fs.readFileSync(file));
  })
  .listen(0, "127.0.0.1");
await once(server, "listening");

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "social-image-"));
const chrome = spawn(
  CHROME,
  ["--headless", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] },
);
try {
  let port;
  for await (const line of createInterface({ input: chrome.stderr })) {
    port = line.match(/^DevTools listening on ws:\/\/[^:]+:(\d+)/)?.[1];
    if (port) break;
  }
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const socket = new WebSocket(tabs.find(({ type }) => type === "page").webSocketDebuggerUrl);
  await once(socket, "open");
  let last = 0;
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++last;
      const hear = ({ data }) => {
        const message = JSON.parse(data);
        if (message.id !== id) return;
        socket.removeEventListener("message", hear);
        if (message.error) reject(new Error(`${method}: ${message.error.message}`));
        else resolve(message.result);
      };
      socket.addEventListener("message", hear);
      socket.send(JSON.stringify({ id, method, params }));
    });
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  // Still, and by day: the same picture on every run.
  await send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-reduced-motion", value: "reduce" },
      { name: "prefers-color-scheme", value: "light" },
    ],
  });
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
  await send("Runtime.evaluate", {
    awaitPromise: true,
    expression: `(async () => {
      if (document.readyState !== "complete") await new Promise((go) => addEventListener("load", go));
      const style = document.createElement("style");
      style.textContent = ${JSON.stringify(STILL)};
      document.head.append(style);
      await document.fonts.ready;
      await document.querySelector(".scene img").decode();
    })()`,
  });
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 84 });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(data, "base64"));
  console.info(`✓ ${path.relative(process.cwd(), out)}, ${Math.round(data.length * 0.00075)} KB`);
  socket.close();
} finally {
  chrome.kill();
  await once(chrome, "exit");
  server.close();
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
