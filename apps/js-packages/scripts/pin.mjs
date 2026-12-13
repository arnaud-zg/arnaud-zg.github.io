// pnpm docs:pin [ref]: which js-packages docs the site builds from. No ref: the newest release.
// A ref is a tag, a branch or a full commit; the exact commit is saved, so a moving branch never
// changes a build. The release runs it without a ref, so a branch pin never reaches production.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

import { packages, PIN, REPO } from "./docs.mjs";

const say = (line) => console.info(`js-packages docs: ${line}`);
const fail = (line, hint) => {
  console.error(`js-packages docs: ${line}${hint ? `\n  ${hint}` : ""}`);
  process.exit(1);
};

if (packages.length === 0) {
  say("no package listed in portfolio.config.ts, nothing to pin");
  process.exit(0);
}

const latestRelease = async () => {
  const api = REPO.replace("https://github.com/", "https://api.github.com/repos/");
  const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  const response = await fetch(`${api}/releases/latest`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    fail(
      `GitHub answered ${response.status} for the latest release`,
      "pin a tag instead: pnpm docs:pin <tag>",
    );
  }
  return (await response.json()).tag_name;
};

/** Every ref of the repository with its commit; for a tag, the commit it points at. */
const remoteRefs = () => {
  const refs = new Map();
  for (const line of execFileSync("git", ["ls-remote", REPO], { encoding: "utf8" }).split("\n")) {
    const [commit, name] = line.split("\t");
    if (!commit || !name) continue;
    const plain = name.replace(/\^\{\}$/, "");
    if (name.endsWith("^{}") || !refs.has(plain)) refs.set(plain, commit);
  }
  return refs;
};

const distance = (a, b) => {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current.push(Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost));
    }
    previous = current;
  }
  return previous[b.length];
};

const ref = process.argv[2] ?? (await latestRelease());
let commit = /^[0-9a-f]{40}$/.test(ref) ? ref : undefined;
let kind = "commit";
if (!commit) {
  const refs = remoteRefs();
  const tag = refs.get(`refs/tags/${ref}`);
  commit = tag ?? refs.get(`refs/heads/${ref}`);
  kind = tag ? "tag" : "branch";
  if (!commit) {
    const names = [...refs.keys()].map((name) => name.replace(/^refs\/(heads|tags)\//, ""));
    const near = names.sort((a, b) => distance(ref, a) - distance(ref, b))[0];
    fail(`${ref} is no tag, branch or full commit of ${REPO}`, near && `did you mean ${near}?`);
  }
}

// The GitHub source reads the repository from the root package.json: a commit from before the
// docs importer has none, and would only fail in the build, after the release pull request.
const raw = REPO.replace("https://github.com/", "https://raw.githubusercontent.com/");
const root = await fetch(`${raw}/${commit}/package.json`);
const repository = root.ok ? (await root.json()).repository : undefined;
if (!repository) {
  fail(
    `${ref} (${commit.slice(0, 7)}) predates the docs importer: its package.json names no repository`,
    "release js-packages first, or pin a newer ref: pnpm docs:pin main",
  );
}

fs.writeFileSync(PIN, `${JSON.stringify({ ref, commit }, null, 2)}\n`);
say(`pinned ${ref} (${commit.slice(0, 7)}) for ${packages.join(", ")}`);
if (kind === "branch")
  say("a branch pin is for checking: the release pins the newest release again");
