// pnpm docs:pin                    every repository at its newest release (the release step)
// pnpm docs:pin <repo> [ref]       one repository at a tag, a branch or a full commit
// The exact commit is saved, so a moving branch never changes a build. The release runs it with no
// argument, so a branch pin never reaches production.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

import { PIN, pins, repos, urlOf } from "./docs.mjs";

const say = (line) => console.info(`docs: ${line}`);
const fail = (line, hint) => {
  console.error(`docs: ${line}${hint ? `\n  ${hint}` : ""}`);
  process.exit(1);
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
const nearest = (wanted, names) =>
  names.toSorted((a, b) => distance(wanted, a) - distance(wanted, b))[0];

const headers = () => {
  const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  return token ? { authorization: `Bearer ${token}` } : {};
};

const latestRelease = async (repo) => {
  const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: headers(),
  });
  if (!response.ok) {
    fail(
      `GitHub answered ${response.status} for the latest release of ${repo}`,
      `pin a ref instead: pnpm docs:pin ${repo} <tag>`,
    );
  }
  return (await response.json()).tag_name;
};

/** Every ref of the repository with its commit; for a tag, the commit it points at. */
const remoteRefs = (repo) => {
  const refs = new Map();
  for (const line of execFileSync("git", ["ls-remote", urlOf(repo)], { encoding: "utf8" }).split(
    "\n",
  )) {
    const [commit, name] = line.split("\t");
    if (!commit || !name) continue;
    const plain = name.replace(/\^\{\}$/, "");
    if (name.endsWith("^{}") || !refs.has(plain)) refs.set(plain, commit);
  }
  return refs;
};

/** The commit `ref` names in `repo`, and whether it is a branch. */
const resolve = (repo, ref) => {
  let commit = /^[0-9a-f]{40}$/.test(ref) ? ref : undefined;
  let branch = false;
  if (!commit) {
    const refs = remoteRefs(repo);
    const tag = refs.get(`refs/tags/${ref}`);
    commit = tag ?? refs.get(`refs/heads/${ref}`);
    branch = !tag;
    if (!commit) {
      const names = [...refs.keys()].map((name) => name.replace(/^refs\/(heads|tags)\//, ""));
      const near = nearest(ref, names);
      fail(`${ref} is no tag, branch or full commit of ${repo}`, near && `did you mean ${near}?`);
    }
  }
  return { commit, branch };
};

if (repos.length === 0) {
  say("no repository in docs of portfolio.config.ts, nothing to pin");
  process.exit(0);
}

const [wanted, ref] = process.argv.slice(2);
const chosen = wanted && (repos.find((r) => r === wanted || r.endsWith(`/${wanted}`)) ?? "");
if (chosen === "") {
  fail(
    `${wanted} is not in docs of portfolio.config.ts`,
    `did you mean ${nearest(wanted, repos)}?`,
  );
}

// Only repositories still configured keep a pin.
const kept = Object.fromEntries(Object.entries(pins()).filter(([repo]) => repos.includes(repo)));
for (const repo of chosen ? [chosen] : repos) {
  const name = (chosen && ref) || (await latestRelease(repo));
  const { commit, branch } = resolve(repo, name);
  kept[repo] = { ref: name, commit };
  say(`pinned ${repo} at ${name} (${commit.slice(0, 7)})`);
  if (branch) say("a branch pin is for checking: the release pins the newest release again");
}
fs.writeFileSync(PIN, `${JSON.stringify(kept, null, 2)}\n`);
