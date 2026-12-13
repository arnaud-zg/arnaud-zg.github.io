// pnpm docs:pin                    every repository at its newest release (the release step)
// pnpm docs:pin <repo> [ref]       one repository at a tag, a branch or a full commit
// The exact commit is saved, so a moving branch never changes a build. The release runs it with no
// argument, so a branch pin never reaches production. Each package's older versions are saved too:
// the newest release of each line before its current one (each minor below 1.0, each major from
// 1.0), from the tags Changesets writes, such as `kit@0.3.2`, but those the package's
// `excludeVersions` range covers in portfolio.config.ts.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import semver from "semver";

import { fail, PIN, pins, prefixes, repos, say, urlOf } from "./docs.mjs";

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

/** `0.3.2` is on line `v0.3`, `1.4.0` on line `v1`: a reader on a line wants its docs. */
const lineOf = ([major, minor]) => (major === 0 ? `v0.${minor}` : `v${major}`);
const parse = (version) => version.split(".").map(Number);
const newer = (a, b) => {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return b[i] - a[i];
  return 0;
};

/**
 * Each package's older versions, from the repository's release tags: `{ kit: [{ name, ref,
 * commit }] }`, newest first. A tag with a prerelease, such as `kit@0.4.0-nightly.1`, is skipped,
 * and so is each release `exclude` covers, such as `{ kit: "<0.2.0" }`.
 */
const versionsOf = (refs, exclude = {}) => {
  const releases = new Map();
  for (const [name, commit] of refs) {
    const tag = /^refs\/tags\/((?:@[^/@]+\/)?[^@]+)@(\d+\.\d+\.\d+)$/.exec(name);
    if (!tag) continue;
    const [, pkg, version] = tag;
    releases.set(pkg, [
      ...(releases.get(pkg) ?? []),
      { version: parse(version), raw: version, ref: name.slice(10), commit },
    ]);
  }
  const versions = {};
  for (const [pkg, list] of releases) {
    const [latest, ...rest] = list.toSorted((a, b) => newer(a.version, b.version));
    const lines = new Map();
    for (const release of rest) {
      const line = lineOf(release.version);
      if (line === lineOf(latest.version) || lines.has(line)) continue;
      // The range only removes older versions: the current one is always the docs' own.
      if (exclude[pkg] && semver.satisfies(release.raw, exclude[pkg])) continue;
      lines.set(line, release);
    }
    const older = [...lines].map(([line, { ref, commit }]) => ({ name: line, ref, commit }));
    if (older.length > 0) versions[pkg] = older;
  }
  return versions;
};

/** Each package's `excludeVersions` range for a repository, checked: a typo stops the pin. */
const excludeOf = (repo) => {
  const exclude = Object.assign(
    {},
    ...prefixes
      .flatMap(([, list]) => list.filter((entry) => entry.repo === repo))
      .map((entry) => entry.excludeVersions ?? {}),
  );
  for (const [pkg, range] of Object.entries(exclude)) {
    if (semver.validRange(range) === null) {
      fail(
        `excludeVersions of ${pkg} in ${repo} is not a semver range: "${range}"`,
        'write it as in package.json, such as "<0.2.0" or "<0.2.0 || 0.5.x"',
      );
    }
  }
  return exclude;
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
  const versions = versionsOf(remoteRefs(repo), excludeOf(repo));
  kept[repo] = { ref: name, commit, ...(Object.keys(versions).length > 0 ? { versions } : {}) };
  const older = Object.values(versions).flat().length;
  say(`pinned ${repo} at ${name} (${commit.slice(0, 7)}), ${older} older versions`);
  if (branch) say("a branch pin is for checking: the release pins the newest release again");
}
fs.writeFileSync(PIN, `${JSON.stringify(kept, null, 2)}\n`);
