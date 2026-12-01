// The whole guard, on small projects written to a temporary folder.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import type { CssGuardConfig } from "../src/index.ts";
import { readBudget } from "../src/budget.ts";
import { run } from "../src/index.ts";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "../src/cli.ts");

const projectOf = (files: Record<string, string>) => {
  const root = mkdtempSync(join(tmpdir(), "css-guard-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
};
const withConfig = (config: CssGuardConfig, files: Record<string, string> = {}) =>
  projectOf({ "css-guard.config.mjs": `export default ${JSON.stringify(config)};`, ...files });

const checked = async (root: string, more: Partial<Parameters<typeof run>[0]> = {}) => {
  const out: string[] = [];
  const err: string[] = [];
  const logger = { log: (text: string) => out.push(text), error: (text: string) => err.push(text) };
  const passed = await run({ commands: ["styles", "budget"], root, logger, ...more });
  return { passed, out: out.join("\n"), err };
};

const STYLES = { source: "ds", sites: ["site"], globalStates: ["html", "[data-theme=dark]"] };
const card = `<div class="card"><p class="card-title">Hi</p></div>
<style is:global>
  .card { padding: 1rem; }
  .card-title { font-weight: 700; }
  .card.is-open { outline: 1px solid; }
</style>`;
const system = {
  "ds/components/Card.astro": card,
  "ds/styles/base.css": "html { color: black; }\n[data-theme=dark] .card { background: black; }",
  "site/pages/index.astro": `---\nimport Card from "ds/Card.astro";\n---\n<Card />`,
};

test("styles: a system whose classes each have one owner passes, and says how many", async () => {
  const { passed, out } = await checked(withConfig({ styles: STYLES }, system), {
    commands: ["styles"],
  });
  assert.equal(passed, true);
  assert.match(out, /✓ Styles: 2 classes, each owned once, across 1 components and 0 shared parts/);
});

test("styles: a component styling a class it does not render fails, with the fix", async () => {
  const files = {
    ...system,
    "ds/components/Card.astro": `${card}<style is:global>.ghost{}</style>`,
  };
  const { passed, err } = await checked(withConfig({ styles: STYLES }, files), {
    commands: ["styles"],
  });
  assert.equal(passed, false);
  assert.deepEqual(err, [
    "ERROR: ds/components/Card.astro styles .ghost, which it does not render: remove the rule, or render the class",
  ]);
});

test("styles: two components styling one class fail, a part they both import passes", async () => {
  const tile = `<div class="card"></div><style is:global>.card { margin: 0; }</style>`;
  const clash = { ...system, "ds/components/Tile.astro": tile };
  const { err } = await checked(withConfig({ styles: STYLES }, clash), { commands: ["styles"] });
  assert.match(
    err.join("\n"),
    /\.card is styled by both ds\/components\/Card\.astro and ds\/components\/Tile\.astro/,
  );

  const shared = `import "./parts/lede.css";\n<p class="lede"></p>`;
  const part = {
    ...system,
    "ds/components/parts/lede.css": ".lede { font-size: 1.2rem; }",
    "ds/components/Intro.astro": shared,
    "ds/components/Outro.astro": shared,
  };
  const { passed, out } = await checked(withConfig({ styles: STYLES }, part), {
    commands: ["styles"],
  });
  assert.equal(passed, true);
  assert.match(out, /1 shared parts/);
});

test("styles: a global sheet reaches a component's class only under a global state", async () => {
  const files = { ...system, "ds/styles/base.css": ".card { color: red; }" };
  const { err } = await checked(withConfig({ styles: STYLES }, files), { commands: ["styles"] });
  assert.deepEqual(err, [
    "ERROR: ds/styles/base.css styles .card, which ds/components/Card.astro owns: style it there, or under a global state",
  ]);
});

test("styles: a site with a <style>, or restyling the system's class, fails", async () => {
  const files = {
    ...system,
    "site/pages/about.astro": "<p>About</p><style>p { color: red; }</style>",
    "site/pages/inline.astro": "<style is:inline>p { color: red; }</style>",
    "site/site.css": ".card { padding: 0; }\n.mine { padding: 0; }",
  };
  const { err } = await checked(withConfig({ styles: STYLES }, files), { commands: ["styles"] });
  assert.deepEqual(err, [
    "ERROR: site/pages/about.astro has a <style>: move its styles into ds",
    "ERROR: site/site.css restyles .card, which ds owns: change it there, or use a class of the site",
  ]);
});

const page = (css: string) => `<html><head><style>${css}</style></head></html>`;
const BUDGET = { sites: { web: "dist" }, skip: ["pagefind"] };
const built = {
  "dist/index.html": page(".a{color:red}"),
  "dist/about/index.html": '<html><link rel="stylesheet" href="/base/_astro/main.css"></html>',
  "dist/_astro/main.css": ".b{color:blue}",
  "dist/pagefind/index.html": page(".search{}"),
};

test("budget: --update records each page's CSS, sorted, past skipped folders", async () => {
  const root = withConfig({ budget: BUDGET }, built);
  const { passed, out } = await checked(root, { commands: ["budget"], update: true });
  assert.equal(passed, true);
  assert.match(out, /✓ CSS budget recorded for 2 pages in css-budget\.json/);
  const recorded = readBudget(join(root, "css-budget.json"));
  assert.deepEqual(Object.keys(recorded), ["web:/", "web:/about/"]);
});

test("budget: pages within their budget pass, a new one asks to be recorded", async () => {
  const root = withConfig({ budget: BUDGET }, built);
  await checked(root, { commands: ["budget"], update: true });
  writeFileSync(join(root, "dist/new.html"), page(".c{}"));
  const { passed, out } = await checked(root, { commands: ["budget"] });
  assert.equal(passed, true);
  assert.match(out, /recommended: may grow 1 %/);
  assert.match(out, /✓ CSS budget: 3 pages within, 1 new: record it with --update/);
});

test("budget: a page past its budget fails, says by how much and how to pass", async () => {
  const root = withConfig({ preset: "strict", budget: BUDGET }, built);
  await checked(root, { commands: ["budget"], update: true });
  writeFileSync(join(root, "dist/index.html"), page(".a{color:red}".repeat(40) + ".z{margin:0}"));
  const { passed, out, err } = await checked(root, { commands: ["budget"] });
  assert.equal(passed, false);
  assert.match(out, /✗ CSS budget: 1 of 2 pages over/);
  assert.equal(err.length, 1);
  assert.match(
    err[0] ?? "",
    /^ERROR: web:\/ ships .* KB of CSS, .* over its budget of .* \(.* \+ 0 %\): cut it, or record it with `css-guard budget --update`$/,
  );
});

test("budget: warnOnly says what is over without failing", async () => {
  const root = withConfig({ preset: "strict", warnOnly: true, budget: BUDGET }, built);
  await checked(root, { commands: ["budget"], update: true });
  writeFileSync(join(root, "dist/index.html"), page(".a{color:red}.y{}.z{}"));
  const { passed, err } = await checked(root, { commands: ["budget"] });
  assert.equal(passed, true);
  assert.match(err[0] ?? "", /^WARNING: web:\//);
});

test("config: an unknown or wrong option stops the run and names what it takes", async () => {
  const root = projectOf({
    "css-guard.config.mjs": `export default { preset: "loose", budget: { sites: {}, slack: 2 } };`,
  });
  await assert.rejects(checked(root), (error: Error) => {
    assert.match(
      error.message,
      /css-guard: "preset" invalid option: expected one of "relaxed"\|"recommended"\|"strict"/,
    );
    assert.match(
      error.message,
      /css-guard: no option "slack" in "budget", only sites, file, growth, skip/,
    );
    return true;
  });
});

test("cli: runs from the project, fails with exit code 1, and refuses a command it does not know", () => {
  const files = { ...system, "site/site.css": ".card { padding: 0; }" };
  const root = withConfig({ styles: STYLES }, files);
  const failing = spawnSync(process.execPath, [CLI, "styles"], { cwd: root, encoding: "utf8" });
  assert.equal(failing.status, 1);
  assert.match(failing.stderr, /ERROR: site\/site\.css restyles \.card/);

  const unknown = spawnSync(process.execPath, [CLI, "lint"], { cwd: root, encoding: "utf8" });
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /no command "lint", only styles, budget/);

  const lost = spawnSync(process.execPath, [CLI], { cwd: tmpdir(), encoding: "utf8" });
  assert.match(lost.stderr, /no config found: add css-guard\.config\.mjs/);
});
