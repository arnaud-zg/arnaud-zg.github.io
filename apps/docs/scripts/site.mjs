// node scripts/site.mjs [--outRoot <folder>]
// For each prefix of docs (packages, skills...): download every repository's pinned docs (docs only,
// kept until the pin moves), import them with starlight-importer, put them together under
// /<prefix>/<name>/ with a home page of one card each, and build one Starlight site into
// <outRoot>/<prefix>/. A prefix with no repository has no site.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { source } from "@starlight-importer/github";
import { importDocs, report } from "starlight-importer";

import { baseOf, fail, pins, prefixes, say, urlOf } from "./docs.mjs";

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

// The words of the home page. Guides are named by the emoji their title opens with, as doc-compass
// writes them; a page without one keeps its own title.
const LABELS = { install: "Install", guides: "Guides" };
const KINDS = new Map([
  ["🚀", "Tutorial"],
  ["🛠", "How-to guides"],
  ["📖", "Reference"],
  ["💡", "Explanation"],
]);
const EMOJI = /^(\p{Extended_Pictographic})\uFE0F?\s*/u;

/** The guides of a project's sidebar group: one link per kind, counted, then its other pages. */
const guidesOf = (items, href, within = "") => {
  const links = new Map();
  for (const item of items) {
    const found = item.slug
      ? [[guideLabel(item, within), href(item.slug)]]
      : [...guidesOf(item.items, href, `${item.label}: `)].map(([label, l]) => [
          label,
          l.href,
          l.count,
        ]);
    // The overview has no label of its own here: the card's name opens it.
    if (item.slug && item.slug.split("/").length === 1) continue;
    for (const [label, to, count = 1] of found) {
      const seen = links.get(label);
      links.set(label, seen ? { ...seen, count: seen.count + count } : { href: to, count });
    }
  }
  return links;
};

/** A page's name on its card: its kind, by its emoji, or its own title, the last part of a path. */
const guideLabel = ({ label }, within) => {
  const emoji = label.match(EMOJI)?.[1] ?? "";
  const kind = within ? undefined : KINDS.get(emoji);
  return kind ?? `${within}${label.replace(EMOJI, "").split("/").pop()}`;
};

/** The package.json of `name` in a downloaded repository, and its folder: its own, or the root. */
const manifestOf = (root, name) =>
  [path.join("packages", name), ""]
    .map((folder) => ({ folder, file: path.join(root, folder, "package.json") }))
    .filter(({ file }) => fs.existsSync(file) && fs.statSync(file).size > 0)
    .map(({ folder, file }) => ({ folder, ...JSON.parse(fs.readFileSync(file, "utf8")) }))
    .find((manifest) => manifest.name === name);

/** The emoji a page's title opens with, if any: "🛡️ expo-native-guard" gives "🛡️". */
const markOf = (page, name) => {
  const title = page.match(/^title:\s*"?(.*?)"?\s*$/m)?.[1] ?? "";
  const mark = title.replace(name, "").trim();
  return /^\p{Extended_Pictographic}/u.test(mark) ? mark : undefined;
};

/** One card of the home page, from a project's sidebar group and its package.json. */
const cardOf = ({ label: name, items = [] }, { repo, root, base, pages }) => {
  const manifest = manifestOf(root, name);
  const index = pages.get(`${name}/index.md`) ?? "";
  const guides = [...guidesOf(items, (slug) => `${base}/${slug}/`)].map(
    ([label, { href, count }]) => ({
      label: count > 1 ? `${label} · ${count}` : label,
      href,
    }),
  );
  const published = manifest && !manifest.private;
  const mark = markOf(index, name);
  return {
    name,
    ...(mark ? { mark } : {}),
    href: `${base}/${name}/`,
    ...(manifest?.version ? { version: `v${manifest.version}` } : {}),
    text: manifest?.description ?? "",
    ...(published ? { install: `npm install ${name}` } : {}),
    guides,
    links: [
      ...(published ? [{ label: "npm", href: `https://www.npmjs.com/package/${name}` }] : []),
      {
        label: "GitHub",
        href: manifest?.folder ? `${urlOf(repo)}/tree/HEAD/${manifest.folder}` : urlOf(repo),
      },
      // Each release's tag holds that version's docs: a reader on an older version finds them there.
      ...(published && manifest?.version
        ? [
            {
              label: "Older versions",
              href: `${urlOf(repo)}/releases?q=${encodeURIComponent(name)}`,
            },
          ]
        : []),
    ],
  };
};

/** Every repository of `prefix`, imported and put together in Starlight's content folder. */
const assemble = (prefix, repos) => {
  const base = baseOf(prefix);
  const pinned = pins();
  fs.rmSync(content, { recursive: true, force: true });
  const sidebar = [];
  const cards = [];
  let total = 0;
  const owners = new Map();
  for (const { repo, only, options } of repos) {
    const pin = pinned[repo] ?? fail(`${repo} is not pinned yet`, `run pnpm docs:pin ${repo}`);
    const root = download(repo, pin);
    // The repository comes from this config, so its package.json need not name it.
    const imported = importDocs({
      source: source({ ...options, root, ref: pin.commit, repo }),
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
    const { pages } = imported;
    total += [...pages.keys()].filter((out) => out !== "index.md").length;
    cards.push(...imported.sidebar.map((group) => cardOf(group, { repo, root, base, pages })));
  }
  const title = prefix[0].toUpperCase() + prefix.slice(1);
  const line = `${cards.length} ${prefix}, ${total} pages of docs, each from its repository at a release.`;
  const front = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(line)}`,
    "template: splash",
    "prev: false",
    "next: false",
    "---",
    "",
    'import DocsIndex from "@arnaud-zg/design/DocsIndex.astro";',
    "",
  ];
  const props = JSON.stringify({ labels: LABELS, items: cards });
  write("index.mdx", [...front, line, "", `<DocsIndex {...${props}} />`, ""].join("\n"));
  fs.writeFileSync(path.join(here, "sidebar.json"), `${JSON.stringify(sidebar, null, 2)}\n`);
};

for (const [prefix, repos] of prefixes) {
  assemble(prefix, repos);
  const outDir = path.resolve(here, outRoot, prefix);
  run("pnpm", ["exec", "astro", "build", "--outDir", outDir], { env: { DOCS_PREFIX: prefix } });
}
