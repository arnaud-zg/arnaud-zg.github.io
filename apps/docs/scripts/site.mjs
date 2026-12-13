// node scripts/site.mjs build [--outRoot <folder>] | dev [kind]
// For each kind of docs (packages, apps...): download every repository's pinned docs (docs only,
// kept until the pin moves), import them with starlight-importer, put them together under
// /<kind>/<name>/ with a home page listing them, and build one Starlight site into
// <outRoot>/<kind>/. A kind with no repository has no site.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { importDocs, report, writeImport } from "starlight-importer";

import { baseOf, kinds, pins, urlOf } from "./docs.mjs";

const here = path.resolve(import.meta.dirname, "..");
const content = path.join(here, "src/content/docs");
const sidebarFile = path.join(here, "sidebar.json");
const say = (line) => console.info(`docs: ${line}`);
const stop = (line, hint) => {
  console.error(`docs: ${line}${hint ? `\n  ${hint}` : ""}`);
  process.exit(1);
};
const run = (command, args, { cwd = here, env } = {}) => {
  const { status } = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (status) process.exit(status);
};

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { outRoot: { type: "string", default: "../portfolio/dist" } },
});
const dev = positionals[0] === "dev";

if (kinds.length === 0) {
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

/** The `description` a page's frontmatter holds, for the kind's home page. */
const descriptionOf = (file) =>
  fs.existsSync(file)
    ? (/^description: (".*")$/m.exec(fs.readFileSync(file, "utf8"))?.[1] ?? '""')
    : '""';

/** Every repository of `kind`, imported and put together in Starlight's content folder. */
const assemble = async (kind, { line, repos }) => {
  const base = baseOf(kind);
  const pinned = pins();
  fs.rmSync(content, { recursive: true, force: true });
  fs.mkdirSync(content, { recursive: true });
  const sidebar = [];
  for (const { repo, only, source = "github", options } of repos) {
    const pin = pinned[repo] ?? stop(`${repo} is not pinned yet`, `run pnpm docs:pin ${repo}`);
    const root = download(repo, pin);
    const staged = path.join(here, ".cache/import", kind, repo);
    // The repository comes from this config, so its package.json need not name it.
    const { source: open } = await import(`@starlight-importer/${source}`);
    const imported = importDocs({
      source: open({ ...options, root, ref: pin.commit, repo }),
      base,
      ...(only ? { only } : {}),
    });
    report(imported, `${repo} at ${pin.ref} (${pin.commit.slice(0, 7)})`);
    if (imported.problems.length > 0) process.exit(1);
    writeImport(imported, path.join(staged, "pages"), path.join(staged, "sidebar.json"));
    // Each repository's own home page stays out: the kind has one home, listing every repository.
    for (const name of fs.readdirSync(path.join(staged, "pages"))) {
      if (name === "index.md") continue;
      if (fs.existsSync(path.join(content, name))) {
        stop(`${repo} and another repository both publish ${base}/${name}/`, "keep one in only");
      }
      fs.cpSync(path.join(staged, "pages", name), path.join(content, name), { recursive: true });
    }
    sidebar.push(...JSON.parse(fs.readFileSync(path.join(staged, "sidebar.json"), "utf8")));
  }
  const list = sidebar.map(({ label }) => {
    const description = JSON.parse(descriptionOf(path.join(content, label, "index.md")));
    return `- [\`${label}\`](${base}/${label}/)${description ? `: ${description}` : ""}`;
  });
  const title = kind[0].toUpperCase() + kind.slice(1);
  fs.writeFileSync(
    path.join(content, "index.md"),
    [
      "---",
      `title: ${JSON.stringify(title)}`,
      `description: ${JSON.stringify(line)}`,
      "---",
      "",
      ...list,
      "",
    ].join("\n"),
  );
  fs.writeFileSync(sidebarFile, `${JSON.stringify(sidebar, null, 2)}\n`);
};

if (dev) {
  const wanted = positionals[1] ?? kinds[0][0];
  const found = kinds.find(([kind]) => kind === wanted) ?? stop(`no repository in docs.${wanted}`);
  await assemble(...found);
  run("pnpm", ["exec", "astro", "dev"], { env: { DOCS_KIND: wanted } });
} else {
  for (const [kind, docs] of kinds) {
    await assemble(kind, docs);
    const outDir = path.resolve(here, values.outRoot, kind);
    run("pnpm", ["exec", "astro", "build", "--outDir", outDir], { env: { DOCS_KIND: kind } });
  }
}
