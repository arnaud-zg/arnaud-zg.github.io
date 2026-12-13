// node scripts/site.mjs build [--outDir <folder>] | dev
// Downloads the pinned js-packages docs (docs only, kept until the pin moves), imports the listed
// packages into Starlight, then runs Astro. With no package listed there is no docs site at all.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { base, packages, pinned, REPO } from "./docs.mjs";

const here = path.resolve(import.meta.dirname, "..");
const cache = path.join(here, ".cache/js-packages");
const say = (line) => console.info(`js-packages docs: ${line}`);
const run = (command, args, cwd = here) => {
  const { status } = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (status) process.exit(status);
};

const { positionals, values } = parseArgs({
  allowPositionals: true,
  // Into the portfolio's build, in the folder the docs are served from: dist/packages.
  options: { outDir: { type: "string", default: `../portfolio/dist/${base.split("/").at(-1)}` } },
});
const dev = positionals[0] === "dev";

if (packages.length === 0) {
  say("no package listed in portfolio.config.ts: no docs site");
  process.exit(0);
}
const pin = pinned();
if (!pin) {
  console.error("js-packages docs: nothing pinned yet\n  run pnpm docs:pin");
  process.exit(1);
}

const downloaded = () => {
  try {
    return execFileSync("git", ["-C", cache, "rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: "pipe",
    }).trim();
  } catch {
    return undefined;
  }
};
if (downloaded() === pin.commit) {
  say(`${pin.ref} (${pin.commit.slice(0, 7)}), already downloaded`);
} else {
  // The pinned commit, docs only: no history, no source code.
  say(`downloading ${pin.ref} (${pin.commit.slice(0, 7)}), docs only`);
  fs.rmSync(cache, { recursive: true, force: true });
  fs.mkdirSync(cache, { recursive: true });
  const git = (...args) => run("git", ["-c", "advice.detachedHead=false", ...args], cache);
  git("init", "-q");
  git("remote", "add", "origin", REPO);
  git(
    "sparse-checkout",
    "set",
    "--no-cone",
    "/docs/",
    "/doc-compass.json",
    "/package.json",
    "/packages/*/README.md",
    "/packages/*/package.json",
  );
  git("fetch", "-q", "--depth", "1", "--filter", "blob:none", "origin", pin.commit);
  git("checkout", "-q", "FETCH_HEAD");
}

run("pnpm", [
  "exec",
  "starlight-importer",
  "--source",
  "github",
  "--root",
  cache,
  "--out",
  "src/content/docs",
  "--sidebar",
  "sidebar.json",
  "--base",
  base,
  "--only",
  packages.join(","),
  "--ref",
  pin.commit,
]);
run("pnpm", dev ? ["exec", "astro", "dev"] : ["exec", "astro", "build", "--outDir", values.outDir]);
