// node scripts/site.mjs [--outRoot <folder>]
// For each prefix of docs (packages, skills...): download every repository's pinned docs (docs only,
// kept until the pin moves), import them with starlight-importer, put them together under
// /<prefix>/<name>/ with a home page of one card each, and build one Starlight site into
// <outRoot>/<prefix>/. A prefix with no repository has no site.
// Each package's older versions, as docs:pin saved them, sit under /<prefix>/<name>/<version>/, and
// its changelog under /<prefix>/<name>/changelog/, from the CHANGELOG.md Changesets writes.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { source } from "@starlight-importer/github";
import { importDocs, report } from "starlight-importer";

import { leadOf } from "../src/search.ts";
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

// What a download keeps: the docs and what the importer reads beside them.
const SPARSE = [
  "/docs/",
  "/doc-compass.json",
  "/package.json",
  "/CHANGELOG.md",
  "/packages/*/README.md",
  "/packages/*/package.json",
  "/packages/*/CHANGELOG.md",
];

/** The commit and the files a download in `folder` holds, or nothing when there is none. */
const downloaded = (folder) => {
  try {
    const at = execFileSync("git", ["-C", folder, "rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: "pipe",
    }).trim();
    const sparse = execFileSync("git", ["-C", folder, "sparse-checkout", "list"], {
      encoding: "utf8",
      stdio: "pipe",
    });
    return { at, sparse: sparse.trim().split("\n") };
  } catch {
    return undefined;
  }
};

/**
 * The repository at a pinned commit, docs only: no history, no source code. The latest docs go in
 * `.cache/repos/<repo>`, an older version in `.cache/versions/<repo>/<ref>`.
 */
const download = (repo, { ref, commit }, folder = path.join(here, ".cache/repos", repo)) => {
  const held = downloaded(folder);
  if (held?.at === commit && SPARSE.every((file) => held.sparse.includes(file))) return folder;
  say(`downloading ${repo} at ${ref} (${commit.slice(0, 7)}), docs only`);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  const git = (...args) =>
    run("git", ["-c", "advice.detachedHead=false", ...args], { cwd: folder });
  git("init", "-q");
  git("remote", "add", "origin", urlOf(repo));
  git("sparse-checkout", "set", "--no-cone", ...SPARSE);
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

/** The Starlight site's title, as the tab shows it after each page's: `packages`. */
let siteTitle = "";

/**
 * A page's title in the browser tab and in search results names its package: "🚀 Tutorial" reads
 * "Tutorial · migration-preflight", "Tutorial · migration-preflight v0.3" for an older version. The
 * heading on the page keeps its own title, and a latest page whose title names its package keeps it.
 */
const named = (text, name, version) => {
  const title = text.match(/^title: (".*")$/m)?.[1];
  if (!title) return text;
  const plainTitle = JSON.parse(title)
    .replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "")
    .trim();
  const known = plainTitle.includes(name);
  if (known && !version) return text;
  const tab = [plainTitle, ...(known ? [] : [name])].join(" · ") + (version ? ` ${version}` : "");
  const head = [
    "head:",
    "  - tag: title",
    `    content: ${JSON.stringify(`${tab} | ${siteTitle}`)}`,
  ];
  return text.replace(/^title: .*$/m, (line) => [line, ...head].join("\n"));
};

/** A page with no description takes `line`, or its own first prose: search results show it. */
const described = (text, line) => {
  const description = line ?? leadOf(text);
  if (!description || /^description: /m.test(text.split("\n---\n")[0])) return text;
  return text.replace(/^title: .*$/m, (title) =>
    [title, `description: ${JSON.stringify(description)}`].join("\n"),
  );
};

/** Writes `text` at `out` in Starlight's content folder. */
const write = (out, text) => {
  fs.mkdirSync(path.dirname(path.join(content, out)), { recursive: true });
  fs.writeFileSync(path.join(content, out), text);
};

// The words of the home page. Guides are named by the emoji their title opens with, as doc-compass
// writes them; a page without one keeps its own title.
const LABELS = { install: "Install", guides: "Guides" };
/**
 * Deletes each older version in `.cache/versions` that no pin lists any more, such as one
 * `excludeVersions` now covers: a version left the pin for good, so its copy only takes space.
 */
const prune = (pinned) => {
  const cache = path.join(here, ".cache/versions");
  const kept = new Set(
    Object.entries(pinned).flatMap(([repo, pin]) =>
      Object.values(pin.versions ?? {})
        .flat()
        .map((version) => path.join(repo, version.ref.replaceAll("/", "+"))),
    ),
  );
  if (!fs.existsSync(cache)) return;
  for (const owner of fs.readdirSync(cache)) {
    for (const name of fs.readdirSync(path.join(cache, owner))) {
      const repo = path.join(owner, name);
      for (const ref of fs.readdirSync(path.join(cache, repo))) {
        if (kept.has(path.join(repo, ref))) continue;
        fs.rmSync(path.join(cache, repo, ref), { recursive: true, force: true });
        say(`deleted ${repo} at ${ref} from the cache: no pin lists it`);
      }
    }
  }
};

const OLDER = "Older versions";
const CHANGELOG = "Changelog";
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
const cardOf = ({ label: name, items = [] }, { repo, root, base, pages, changelogs }) => {
  const manifest = manifestOf(root, name);
  const index = pages.get(`${name}/index.md`) ?? "";
  // Older versions are for the few on an old release: the card shows the latest docs only.
  const latestItems = items.filter((item) => item.label !== OLDER);
  const guides = [...guidesOf(latestItems, (slug) => `${base}/${slug}/`)].map(
    ([label, { href, count }]) => ({
      label: count > 1 ? `${label} · ${count}` : label,
      href,
    }),
  );
  if (changelogs.has(name)) guides.push({ label: CHANGELOG, href: `${base}/${name}/changelog/` });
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
    ],
  };
};

/** Where a version opens: its overview, else its first page. */
const firstSlug = (pages) => {
  const outs = [...pages.keys()];
  const first = outs.find((out) => out.endsWith("/index.md")) ?? outs[0] ?? "";
  return first.replace(/\.md$/, "").replace(/\/index$/, "");
};

const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** What the top of an older version's pages says: which version, and the way to the latest. */
const bannerOf = ({ name, version, latest, base, changelog }) => {
  const at = `${base}/${name}/`;
  const changes = changelog ? ` or <a href="${at}changelog/">see what changed</a>` : "";
  return `You are reading ${escape(name)} ${escape(version)}. <a href="${at}">Read the latest${
    latest ? `, v${escape(latest)}` : ""
  }</a>${changes}.`;
};

/** `v0.3` and `0.3.2` as numbers to compare: `[0, 3]`, `[0, 3, 2]`. */
const numbers = (version) => version.replace(/^v/, "").split(".").map(Number);
/** Whether line `name` (`v0.3`, `v1`) is older than `latest` (`0.4.1`): its last number is lower. */
const before = (name, latest) => {
  const line = numbers(name);
  const current = numbers(latest).slice(0, line.length);
  const i = line.findIndex((n, at) => n !== current[at]);
  return i !== -1 && line[i] < current[i];
};

/**
 * The older versions of `group`, as docs:pin saved them, imported under `<group>/<version>/`. A
 * version whose docs do not import, such as one from before the docs had their place, is left out.
 */
const olderVersions = (group, versions, { repo, options, base, latest, changelog }) =>
  // Only lines before the docs' own version: a repository pinned at an older commit has them too.
  versions
    .filter(({ name }) => !latest || before(name, latest))
    .flatMap((version) => {
      const root = download(
        repo,
        version,
        path.join(here, ".cache/versions", repo, version.ref.replaceAll("/", "+")),
      );
      const imported = importDocs({
        source: source({ ...options, root, ref: version.commit, repo }),
        base,
        only: [group],
        version: {
          name: version.name,
          banner: bannerOf({ name: group, version: version.name, latest, base, changelog }),
        },
      });
      if (imported.problems.length > 0 || imported.pages.size === 0) {
        say(`${group} ${version.name} left out: its docs at ${version.ref} do not import`);
        return [];
      }
      return [{ name: version.name, pages: imported.pages }];
    });

/** Every repository of `prefix`, imported and put together in Starlight's content folder. */
const assemble = (prefix, repos) => {
  const base = baseOf(prefix);
  siteTitle = siteOf(prefix)?.label ?? prefix;
  const pinned = pins();
  prune(pinned);
  fs.rmSync(content, { recursive: true, force: true });
  const sidebar = [];
  const cards = [];
  const changelogs = [];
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
      // A package's front page says what its package.json does.
      const line = out === `${name}/index.md` ? manifestOf(root, name)?.description : undefined;
      write(out, named(described(text, line), name));
    }
    // An importer older than versions returns no changelogs: it cannot place older versions either.
    const found = imported.changelogs ?? new Map();
    if (!imported.changelogs && pin.versions) {
      fail("this starlight-importer cannot import older versions", "update starlight-importer");
    }
    for (const group of imported.sidebar) {
      const name = group.label;
      const changelog = found.get(name);
      if (changelog) {
        changelogs.push({
          name,
          base: `${name}/changelog`,
          // starlight-changelogs reads it from the site's folder.
          changelog: path.relative(here, path.join(root, changelog)),
        });
      }
      const latest = manifestOf(root, name)?.version;
      const older = olderVersions(name, pin.versions?.[name] ?? [], {
        repo,
        options,
        base,
        latest,
        changelog,
      });
      for (const { name: version, pages } of older) {
        for (const [out, text] of pages) write(out, named(text, name, version));
      }
      // The versions come after the guides: the latest docs are what most readers want.
      if (older.length > 0) {
        group.items.push({
          label: OLDER,
          collapsed: true,
          items: older.map((v) => ({ label: v.name, slug: firstSlug(v.pages) })),
        });
      }
    }
    sidebar.push(...imported.sidebar);
    const { pages } = imported;
    total += [...pages.keys()].filter((out) => out !== "index.md").length;
    cards.push(
      ...imported.sidebar.map((group) =>
        cardOf(group, { repo, root, base, pages, changelogs: found }),
      ),
    );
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
  fs.writeFileSync(path.join(here, "changelogs.json"), `${JSON.stringify(changelogs, null, 2)}\n`);
};

for (const [prefix, repos] of prefixes) {
  assemble(prefix, repos);
  const outDir = path.resolve(here, outRoot, prefix);
  run("pnpm", ["exec", "astro", "build", "--outDir", outDir], { env: { DOCS_PREFIX: prefix } });
}
