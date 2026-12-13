// node scripts/site.mjs [--outRoot <folder>]
// For each prefix of docs (packages, skills...): download every repository's pinned docs (docs only,
// kept until the pin moves), import them with starlight-importer, put them together under
// /<prefix>/<name>/ with a home page listing them, and build one Starlight site into
// <outRoot>/<prefix>/. A prefix with no repository has no site.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { source } from "@starlight-importer/github";
import { importDocs, report } from "starlight-importer";

import { baseOf, fail, pins, prefixes, say, siteOf, urlOf } from "./docs.mjs";

const here = path.resolve(import.meta.dirname, "..");
const content = path.join(here, "src/content/docs");
const run = (command, args, { cwd = here, env } = {}) => {
  const { status } = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (status) process.exit(status);
};

const { outRoot } = parseArgs({
  options: { outRoot: { type: "string", default: "../portfolio/dist" } },
}).values;

if (prefixes.length === 0) {
  say("no repository in docs of portfolio.config.ts: no docs site");
  process.exit(0);
}

/** The repository's pinned commit, docs only: no history, no source code. */
const download = (repo, { ref, commit }) => {
  const folder = path.join(here, ".cache/repos", repo);
  let at;
  try {
    at = execFileSync("git", ["-C", folder, "rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch {
    at = undefined;
  }
  if (at?.trim() === commit) return folder;
  say(`downloading ${repo} at ${ref} (${commit.slice(0, 7)}), docs only`);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  const git = (...args) =>
    run("git", ["-c", "advice.detachedHead=false", ...args], { cwd: folder });
  git("init", "-q");
  git("remote", "add", "origin", urlOf(repo));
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
  git("fetch", "-q", "--depth", "1", "--filter", "blob:none", "origin", commit);
  git("checkout", "-q", "FETCH_HEAD");
  // Links to source files, examples or images go to GitHub, so only their existence matters: each
  // file of the commit that was not downloaded gets an empty stand-in, from the tree alone.
  const tree = execFileSync("git", ["-C", folder, "ls-tree", "-r", "--name-only", "HEAD"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  for (const file of tree.split("\n").filter(Boolean)) {
    const full = path.join(folder, file);
    if (fs.existsSync(full)) continue;
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, "");
  }
  return folder;
};

/** Writes `text` at `out` in Starlight's content folder. */
const write = (out, text) => {
  fs.mkdirSync(path.dirname(path.join(content, out)), { recursive: true });
  fs.writeFileSync(path.join(content, out), text);
};

/** Every repository of `prefix`, imported and put together in Starlight's content folder. */
const assemble = (prefix, repos) => {
  const base = baseOf(prefix);
  const pinned = pins();
  fs.rmSync(content, { recursive: true, force: true });
  const sidebar = [];
  const owners = new Map();
  for (const { repo, only, options } of repos) {
    const pin = pinned[repo] ?? fail(`${repo} is not pinned yet`, `run pnpm docs:pin ${repo}`);
    // The repository comes from this config, so its package.json need not name it.
    const imported = importDocs({
      source: source({ ...options, root: download(repo, pin), ref: pin.commit, repo }),
      base,
      ...(only ? { only } : {}),
    });
    report(imported, `${repo} at ${pin.ref} (${pin.commit.slice(0, 7)})`);
    if (imported.problems.length > 0) process.exit(1);
    // Each repository's own home page stays out: the prefix has one home, listing every repository.
    for (const [out, text] of imported.pages) {
      if (out === "index.md") continue;
      const name = out.split("/")[0];
      if ((owners.get(name) ?? repo) !== repo) {
        fail(`${owners.get(name)} and ${repo} both publish ${base}/${name}/`, "keep one in only");
      }
      owners.set(name, repo);
      write(out, text);
    }
    sidebar.push(...imported.sidebar);
  }
  const list = sidebar.map(({ label }) => `- [\`${label}\`](${base}/${label}/)`);
  const title = prefix[0].toUpperCase() + prefix.slice(1);
  const front = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(siteOf(prefix)?.line ?? "")}`,
    "---",
    "",
  ];
  write("index.md", [...front, ...list, ""].join("\n"));
  fs.writeFileSync(path.join(here, "sidebar.json"), `${JSON.stringify(sidebar, null, 2)}\n`);
};

for (const [prefix, repos] of prefixes) {
  assemble(prefix, repos);
  const outDir = path.resolve(here, outRoot, prefix);
  run("pnpm", ["exec", "astro", "build", "--outDir", outDir], { env: { DOCS_PREFIX: prefix } });
}
