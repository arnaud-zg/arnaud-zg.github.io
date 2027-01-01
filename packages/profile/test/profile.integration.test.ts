// The whole profile, on its in-memory adapters: refreshed, then shown from what was saved.
import assert from "node:assert/strict";
import { test } from "node:test";

import type { Ports, Saved } from "../src/profile.ts";
import { memoryFeed } from "../src/articles/adapters/memory.feed.ts";
import { createProfile } from "../src/composition.ts";
import { memoryHost } from "../src/contributions/adapters/memory.host.ts";
import { careerQuiltOf } from "../src/contributions/domain/CareerQuilt.ts";
import { profileOf } from "../src/profile.ts";
import { memoryRegistry } from "../src/quests/adapters/memory.registry.ts";
import { memoryScorecards } from "../src/quests/adapters/memory.scorecards.ts";
import { memoryWeb } from "../src/shared/adapters/memory.web.ts";
import { memorySkills } from "../src/skills/adapters/memory.skills.ts";
import { readmeSkills } from "../src/skills/adapters/readme.skills.ts";

const job = { role: "Engineer", stack: "Go, SQL", fullTime: true };
const promotion = { at: "2020-03", label: "Senior", title: "Senior engineer" };
const settings = {
  career: {
    school: { name: "School", role: "Intern" },
    stations: [
      {
        ...job,
        name: "Lab",
        emoji: "L",
        motion: "fizz",
        start: "2015-01",
        end: "2015-06",
        fullTime: false,
      },
      { ...job, name: "Acme", start: "2018-01", end: "2022-12", milestones: [promotion] },
      { ...job, name: "Now Inc", emoji: "N", motion: "pulse", start: "2023-01" },
    ],
  },
  github: {
    user: "me",
    ownOrgs: ["mine", "Employer"],
    keepOrgs: ["employer"],
    excludeRepos: ["a/sandbox"],
    shownKinds: ["Fix", "Feature"],
    trivial: /typo/i,
    recentMonths: 6,
  },
  npm: {
    maintainer: "me",
    parkedVersion: /^0\.0\.0(-|$)/,
    activeMonths: 24,
    lines: {},
    maturity: { save: "", quests: [] },
    groups: [{ name: "Ship", emoji: "S", match: ["release"] }],
    otherGroup: "Other",
    otherEmoji: "O",
    minTileShare: 0.3,
    minTileBeside: 0.4,
  },
  skills: { repo: "me/skills" },
  substack: { feed: "https://me.substack.com/feed" },
};

const undated = (...versions: string[]): Record<string, string> =>
  Object.fromEntries(versions.map((one) => [one, ""]));
const published = (name: string, more = {}) => ({
  name,
  version: "1.0.0",
  date: "2025-12-01",
  description: `${name}: how`,
  keywords: [],
  href: "",
  versions: undated("0.0.0", "1.0.0"),
  downloads: 5,
  ...more,
});
const packages = [
  published("release-kit", { versions: undated("0.0.0", ..."12345678") }),
  published("@release-kit/plugin"),
  published("x"),
  published("y"),
  published("old", { date: "2020-01-01" }),
  published("parked", { version: "0.0.0" }),
  published("held", { description: "Coming soon" }),
];
const pull = (repo: string, title: string, lines: [number, number] = [10, 2]) => ({
  repo,
  title,
  url: `https://github.com/${repo}/pull/${title.length}`,
  date: "2025-01-01",
  author: "me",
  lines,
});
const pullRequests = [
  pull("a/small", "fix(core): one", [1, 1]),
  pull("a/big", "fix: two"),
  pull("a/big", "feat: three"),
  pull("a/big", "fix: one more typo"),
  pull("a/big", "docs: a page"),
  pull("a/sandbox", "fix: it"),
  pull("mine/own", "fix: it"),
  pull("employer/app", "feat: nine", [5, 0]),
];
// Within the six months before 2026-01-15.
const recent = (repo: string, n: number, title: string, more = {}) => ({
  ...pull(repo, title),
  url: `https://github.com/${repo}/pull/${n}`,
  date: "2025-12-01",
  ...more,
});
const mine = (n: number) => ({ url: `https://github.com/a/new/issues/${n}`, author: "Me" });
const recentPullRequests = [
  recent("a/big", 90, "fix(core): keep the range"),
  recent("a/big", 91, "feat: share it", { open: true, date: "2025-11-01" }),
  recent("a/new", 92, "feat: add it", { open: true, date: "2026-01-10", closes: [mine(5)] }),
  recent("a/new", 93, "fix: parse", {
    open: true,
    closes: [{ url: "https://github.com/a/new/issues/6", author: "someone" }],
  }),
  recent("a/old", 94, "fix: stale", { open: true, date: "2025-01-01" }),
  recent("a/big", 95, "fix: a typo", { open: true }),
  recent("mine/own", 96, "fix: it", { open: true }),
];
const tool = { description: "🚀 A tool (fast). More" };
const lastYear = 1234;
const repositories = {
  "a/small": tool,
  "a/big": tool,
  "mine/own": tool,
  "employer/app": tool,
  "a/new": { description: "New" },
};
const article = { title: "T", subtitle: "S", url: "u", date: "2025-11-05", image: "i" };
const skill = { name: "do-it", use: "Do it", href: "h" };
const saved: Saved = {
  github: {
    prs: [{ repo: "a/saved", title: "fix: it", url: "u", date: "2025-01-01" }],
    repos: {
      "a/saved": { about: "Saved" },
      "a/big": { about: "A tool" },
    },
    open: [],
    closes: {},
    lines: { u: [3, 4] },
    contributions: { total: 900, asOf: "2025-06-01" },
  },
  npm: [],
  skills: [{ name: "saved", use: "", href: "" }],
  substack: [],
};
const registryOf = (some: typeof packages) => memoryRegistry({ packages: some, maintainer: "me" });

const profileOn = (some: Partial<Ports>, data: Saved) => {
  const ports = {
    registry: registryOf(packages),
    scores: memoryScorecards(),
    host: memoryHost({ pullRequests, repositories, lastYear }),
    feed: memoryFeed([article]),
    list: memorySkills([skill]),
    ...some,
  };
  const run = { now: new Date("2026-01-15"), saved: data };
  return profileOf({ settings, ports, run });
};
const profileWith = async (some: Partial<Ports> = {}) => {
  const { live } = profileOn(some, saved);
  const [github, npm, skills, substack] = await Promise.all([
    live.github(),
    live.npm(),
    live.skills(),
    live.substack(),
  ]);
  return profileOn(some, { github, npm, skills, substack });
};
const down = () => Promise.reject(new Error("down"));
const allDown: Partial<Ports> = {
  registry: { publishedBy: down, versionsOf: down, downloadsIn: down },
  scores: { proven: down },
  host: {
    mergedPullRequests: down,
    openPullRequests: down,
    issuesClosedBy: down,
    repository: down,
    linesOf: down,
    contributionsInLastYear: down,
    contributionYears: down,
  },
  feed: { articles: down, coverOf: (image) => image },
  list: { skills: down },
};

test("career: experience counts full-time jobs, newest first, with promotions", () => {
  const career = profileOn({}, saved).career();
  assert.deepEqual([career.years, career.longestYears], [8, 5]);
  assert.deepEqual(career.current, { role: "Engineer", company: "Now Inc" });
  assert.deepEqual(
    career.roles.map(({ company, dates }) => [company, dates]),
    [
      ["Now Inc", "2023 → now"],
      ["Acme", "2018 → 2022"],
    ],
  );
  const started = { title: "Engineer" };
  assert.deepEqual(career.roles[1].titles, [started, { title: "Senior engineer", since: "2020" }]);
  assert.equal(career.early.years, "2015–2015");
});

test("career: each job brings its emoji and its motion to its row, early ones too", () => {
  const career = profileOn({}, saved).career();
  assert.deepEqual(
    career.roles.map(({ emoji, motion }) => [emoji, motion]),
    [
      ["N", "pulse"],
      [undefined, undefined],
    ],
  );
  assert.deepEqual([career.early.stints[0].emoji, career.early.stints[0].motion], ["L", "fizz"]);
});

test("career: each job carries its months, the current one left open", () => {
  const career = profileOn({}, saved).career();
  assert.deepEqual(career.roles[0].since, "2023-01");
  assert.equal(career.roles[0].until, undefined);
  assert.deepEqual(
    [career.early.stints[0].since, career.early.stints[0].until],
    ["2015-01", "2015-06"],
  );
});

test("side quests: plugins join their tool and count its releases, parked ones are left out, old ones move to earlier", async () => {
  const quests = (await profileWith()).sideQuests();
  assert.deepEqual([quests.tools, quests.releases], [3, 11]);
  assert.deepEqual([quests.downloads, quests.month], [15, "December 2025"]);
  assert.deepEqual(
    quests.earlier.map(({ name }) => name),
    ["old"],
  );
  const [ship, other] = quests.groups;
  assert.deepEqual([ship.name, ship.tiles[0].tool.line], ["Ship", "release-kit"]);
  assert.equal(ship.tiles[0].tool.members, 2);
  assert.deepEqual(
    other.tiles.map(({ tool, releases, weight }) => [tool.name, releases, weight]),
    [
      ["x", 1, 3.3],
      ["y", 1, 3.3],
    ],
  );
});

test("side quests: a small tool beside a big one is drawn at least a share of it", async () => {
  const registry = registryOf([
    published("release-big", { versions: undated(..."0123456789") }),
    published("release-small", { versions: undated("1.0.0") }),
  ]);
  const [ship] = (await profileWith({ registry })).sideQuests().groups;
  assert.deepEqual(
    ship.tiles.map(({ tool, weight }) => [tool.name, weight]),
    [
      ["release-big", 10],
      ["release-small", 4],
    ],
  );
});

test("side quests: nightlies and release candidates are not releases", async () => {
  const versions = undated("0.0.0-stage", "1.0.0", "1.1.0-nightly.0", "1.1.0-rc.1", "1.1.0");
  const registry = registryOf([published("a", { versions })]);
  assert.equal((await profileWith({ registry })).sideQuests().releases, 2);
});

test("side quests: monthly releases are the stable ones of the last full month", async () => {
  const versions = {
    "1.0.0": "2025-11-30",
    "1.1.0": "2025-12-01",
    "1.2.0": "2025-12-31",
    "1.3.0-rc.1": "2025-12-31",
    "1.3.0": "2026-01-01",
  };
  const registry = registryOf([published("a", { versions })]);
  const quests = (await profileWith({ registry })).sideQuests();
  assert.deepEqual([quests.monthlyReleases, quests.releases], [2, 4]);
});

test("side quests: yearly releases are those of this month so far and the eleven before it", async () => {
  const versions = {
    "0.9.0": "2025-01-31",
    "1.0.0": "2025-02-01",
    "1.1.0": "2025-12-31",
    "1.2.0": "2026-01-02",
  };
  const registry = registryOf([published("a", { versions })]);
  const quests = (await profileWith({ registry })).sideQuests();
  assert.deepEqual([quests.yearlyReleases, quests.releases], [3, 4]);
});

test("side quests: a plugin's releases count for its tool", async () => {
  const versions = { "1.0.0": "2025-12-02", "1.1.0": "2025-12-20" };
  const registry = registryOf([
    published("kit", { versions }),
    published("@kit/plugin", { versions: { "1.0.0": "2025-12-10" } }),
  ]);
  const quests = (await profileWith({ registry })).sideQuests();
  assert.deepEqual([quests.tools, quests.monthlyReleases, quests.releases], [1, 3, 3]);
});

test("side quests: a refresh saves them by name, whatever their releases", async () => {
  const registry = registryOf([
    published("b", { versions: undated("1.0.0") }),
    published("a", { versions: undated("1.0.0", "1.1.0") }),
    published("c", { versions: undated("1.0.0", "1.1.0", "1.2.0") }),
  ]);
  const npm = await profileOn({ registry }, saved).live.npm();
  assert.deepEqual(
    npm.map(({ name }) => name),
    ["a", "b", "c"],
  );
});

test("side quests: the page shows the same order however the saved file is ordered", () => {
  const quest = (name: string, releases: number, updated: string) => ({
    name,
    month: "December 2025",
    downloads: 1,
    line: name,
    href: "",
    keywords: [],
    updated,
    members: 1,
    releases,
    monthlyReleases: 0,
    yearlyReleases: 0,
  });
  const quests = [
    quest("b-old", 9, "2020-01-01"),
    quest("a-old", 9, "2020-01-01"),
    quest("c-old", 30, "2020-01-01"),
    quest("b-new", 2, "2025-12-01"),
    quest("a-new", 2, "2025-12-01"),
  ];
  const shown = (npm: typeof quests) => {
    const { earlier, groups } = profileOn({}, { ...saved, npm }).sideQuests();
    const tiles = groups.flatMap(({ tiles }) => tiles.map(({ tool }) => tool.name));
    return { earlier: earlier.map(({ name }) => name), tiles };
  };
  assert.deepEqual(shown(quests), shown([...quests].reverse()));
  assert.deepEqual(shown(quests).earlier, ["c-old", "a-old", "b-old"]);
  assert.deepEqual(shown(quests).tiles, ["a-new", "b-new"]);
});

test("side quests: one missing figure leaves the total out", async () => {
  const registry = registryOf([published("a"), published("b", { downloads: undefined })]);
  assert.equal((await profileWith({ registry })).sideQuests().downloads, undefined);
});

test("side quests: a refresh without any figure fails", async () => {
  const registry = { ...registryOf(packages), downloadsIn: down };
  await assert.rejects(profileOn({ registry }, saved).live.npm(), /down/);
});

test("contributions: every repository with the lines merged there, those in review apart, and the years it spans", async () => {
  const host = memoryHost({
    pullRequests: [...pullRequests, ...recentPullRequests],
    repositories,
    lastYear,
  });
  const { repos, figures } = (await profileWith({ host })).contributions();
  const rows = repos.map(({ repo, from, to, merged, review, added, removed, pending }) => ({
    repo,
    years: `${from}–${to}`,
    prs: [merged, review],
    lines: [added, removed],
    pending: pending && [pending.added, pending.removed],
  }));
  assert.deepEqual(rows, [
    { repo: "a/new", years: "2025–2026", prs: [0, 2], lines: [0, 0], pending: [20, 4] },
    { repo: "a/big", years: "2025–2025", prs: [3, 1], lines: [30, 6], pending: [10, 2] },
    { repo: "a/small", years: "2025–2025", prs: [1, 0], lines: [1, 1], pending: undefined },
    { repo: "employer/app", years: "2025–2025", prs: [1, 0], lines: [5, 0], pending: undefined },
  ]);
  assert.deepEqual(figures, { added: 36, removed: 7, projects: 4, from: 2025, to: 2026 });
});

test("contributions: every merged pull request by repository, and those in review lately", async () => {
  const host = memoryHost({
    pullRequests: [...pullRequests, ...recentPullRequests],
    repositories,
    lastYear,
  });
  const { repos } = (await profileWith({ host })).contributions();
  const threads = repos.map(({ repo, about, threads }) => [
    repo,
    about,
    threads.map(({ status, title }) => `${status}: ${title}`),
  ]);
  assert.deepEqual(threads, [
    ["a/new", "New", ["review: Add it", "review: Parse"]],
    [
      "a/big",
      "A tool",
      ["merged: Keep the range", "review: Share it", "merged: Two", "merged: Three"],
    ],
    ["a/small", "A tool", ["merged: One"]],
    ["employer/app", "A tool", ["merged: Nine"]],
  ]);
});

test("contributions: an issue one reported folds into the pull request that closes it", async () => {
  const host = memoryHost({
    pullRequests: [...pullRequests, ...recentPullRequests],
    repositories,
    lastYear,
  });
  const { repos } = (await profileWith({ host })).contributions();
  const [added, parsed] = repos[0].threads;
  assert.deepEqual(added.reported, [{ number: "5", url: "https://github.com/a/new/issues/5" }]);
  assert.deepEqual(parsed.reported, []);
});

test("contributions: own work is left out even when the host returns it", async () => {
  const host = memoryHost({
    pullRequests: [...pullRequests, ...recentPullRequests],
    repositories,
    lastYear,
  });
  const careless = {
    ...host,
    mergedPullRequests: () => host.mergedPullRequests({ author: "me", outside: [] }),
    openPullRequests: () => host.openPullRequests({ author: "me", outside: [] }),
  };
  const { repos } = (await profileWith({ host: careless })).contributions();
  assert.deepEqual(repos.map(({ repo }) => repo).sort(), [
    "a/big",
    "a/new",
    "a/small",
    "employer/app",
  ]);
});

test("contributions: the profile's count for the last year, dated by the refresh", async () => {
  const { calendar } = (await profileWith()).contributions();
  assert.deepEqual(calendar, { total: 1234, asOf: "2026-01-15" });
  assert.deepEqual(profileOn(allDown, saved).contributions().calendar, saved.github.contributions);
});

test("saved data from before the last year was read shows neither figure", () => {
  const before = { ...saved, github: { ...saved.github, contributions: { total: 2925 } } };
  const quest = {
    name: "a",
    month: "December 2025",
    line: "",
    href: "",
    keywords: [],
    updated: "2025-12-01",
    members: 1,
    releases: 4,
    monthlyReleases: 1,
  };
  const profile = profileOn(allDown, { ...before, npm: [quest] });
  assert.equal(profile.contributions().calendar, undefined);
  assert.equal(profile.sideQuests().yearlyReleases, undefined);
});

test("quilt: a count has the same level in every year, and the year under way stops today", async () => {
  const years = [
    { year: 2026, counts: [8, 1, 0, ...Array.from({ length: 362 }, () => 0)] },
    { year: 2025, counts: [0, 1, 2, 4, 8, 4, 2] },
  ];
  const host = memoryHost({ pullRequests, repositories, lastYear, years });
  const quilt = (await profileWith({ host })).quilt();
  assert.equal(quilt?.total, 30);
  assert.deepEqual(
    quilt.patches.map(({ year, total }) => [year, total]),
    [
      [2025, 21],
      [2026, 9],
    ],
  );
  const [before, now] = quilt.patches;
  assert.deepEqual(before.counts, [0, 1, 2, 4, 8, 4, 2]);
  assert.deepEqual(before.levels, [0, 1, 2, 3, 4, 3, 2]);
  assert.deepEqual(now.levels.slice(0, 3), [4, 1, 0]);
  assert.equal(now.levels.length, 15);
});

test("quilt: one very busy day leaves the other days their shades", async () => {
  const years = [{ year: 2025, counts: [1, 5, 40, 200, 2, 30] }];
  const host = memoryHost({ pullRequests, repositories, lastYear, years });
  const quilt = (await profileWith({ host })).quilt();
  assert.deepEqual(quilt?.patches[0].levels, [1, 2, 3, 4, 1, 3]);
});

test("quilt: a year has its key events, launches that count and fixes merged, on their day", () => {
  const pr = (title: string) => ({ repo: "a/b", title, url: "u", date: "2025-02-01T23:30:00Z" });
  const quilt = careerQuiltOf({
    saved: [
      { year: 2024, days: "1" },
      { year: 2025, days: "0 2" },
    ],
    merged: [pr("fix(core): keep the range"), pr("test: cover it")],
    tools: [
      { name: "kit", line: "Does this", launched: "2025-01-02" },
      { name: "unscored", line: "No scorecard" },
    ],
  });
  const [before, after] = quilt.patches;
  assert.deepEqual(before.events, []);
  assert.deepEqual(after.events, [
    { kind: "launch", name: "kit", text: "Does this", day: 1 },
    { kind: "merge", name: "a/b", text: "Keep the range", day: 31 },
  ]);
});

test("quilt: the last twelve months run over two years, with their events", () => {
  const { recent } = careerQuiltOf({
    saved: [
      { year: 2026, days: ["9", ...Array.from({ length: 363 }, () => "0"), "2"].join(" ") },
      { year: 2027, days: "4" },
    ],
    merged: [],
    tools: [
      { name: "too-early", line: "", launched: "2026-01-01" },
      { name: "kit", line: "Does this", launched: "2027-01-01" },
    ],
  });
  assert.equal(recent.from, "2026-01-02");
  assert.equal(recent.counts.length, 365);
  assert.deepEqual(recent.counts.slice(-2), [2, 4]);
  assert.equal(recent.total, 6);
  assert.deepEqual(recent.events, [{ kind: "launch", name: "kit", text: "Does this", day: 364 }]);
});

test("quilt: a first year has quiet days before it in the last twelve months", () => {
  const { recent } = careerQuiltOf({ saved: [{ year: 2027, days: "1 3" }], merged: [], tools: [] });
  assert.equal(recent.from, "2026-01-03");
  assert.deepEqual(recent.counts.slice(-3), [0, 1, 3]);
  assert.equal(recent.total, 4);
});

test("side quests: the scorecard says which launches count", async () => {
  const versions = { "0.0.0": "2015-01-01", "0.2.0": "2025-07-01", "0.1.0": "2025-06-01" };
  const registry = registryOf([published("scored", { versions }), published("not", { versions })]);
  const scores = memoryScorecards(["scored"]);
  const npm = await profileOn({ registry, scores }, saved).live.npm();
  assert.deepEqual(
    npm.map(({ name, launched }) => [name, launched]),
    [
      ["not", undefined],
      ["scored", "2025-06-01"],
    ],
  );
});

test("quilt: saved data from before the years were read shows none", () => {
  assert.equal(profileOn(allDown, saved).quilt(), undefined);
});

test("articles and skills are given as they are", async () => {
  const profile = await profileWith();
  assert.deepEqual(profile.articles(), [article]);
  assert.deepEqual(profile.skills(), [skill]);
});

test("a build shows the saved data, even with every source down", () => {
  const profile = profileOn(allDown, saved);
  const [kept] = profile.contributions().repos;
  assert.deepEqual(
    [kept.repo, kept.about, kept.added, kept.removed, kept.from],
    ["a/saved", "Saved", 3, 4, 2025],
  );
  assert.equal(profile.skills()[0].name, "saved");
  assert.deepEqual(profile.articles(), []);
  assert.equal(profile.sideQuests().tools, 0);
});

test("a refresh fails when a source is down", async () => {
  const { live } = profileOn(allDown, saved);
  for (const read of Object.values(live)) await assert.rejects(read(), /down/);
});

test("a refresh asks again for what is saved", async () => {
  const { repos } = await profileOn({}, saved).live.github();
  assert.deepEqual(repos["a/big"], { about: "A tool" });
});

test("contributions: only what is shown is saved", async () => {
  const { prs, repos, lines } = await profileOn({}, saved).live.github();
  const shown = ["a/small", "a/big", "a/big", "employer/app"];
  assert.deepEqual(
    prs.map(({ repo }) => repo),
    shown,
  );
  assert.deepEqual(Object.keys(repos), [...new Set(shown)]);
  assert.deepEqual(
    Object.keys(lines),
    prs.map(({ url }) => url),
  );
});

test("contributions: stale pull requests and other people's issues are not saved", async () => {
  const host = memoryHost({
    pullRequests: [...pullRequests, ...recentPullRequests],
    repositories,
    lastYear,
  });
  const { open, closes } = await profileOn({ host }, saved).live.github();
  assert.deepEqual(
    open.map(({ url }) => url.split("/").at(-1)),
    ["91", "92", "93"],
  );
  assert.deepEqual(closes, { "https://github.com/a/new/pull/92": [mine(5).url] });
});

test("skills: a refresh saves each explanation, and a build shows it from the saved data", async () => {
  const raw = "https://raw.githubusercontent.com/me/skills/HEAD";
  const web = memoryWeb({
    [`${raw}/README.md`]: "| Do it | [`do-it`](./docs/do-it/README.md) |",
    [`${raw}/docs/do-it/explanation.md`]: "# 💡 Explanation: why\n\n## Part\n\nText.",
  });
  const list = readmeSkills({ web, repo: "me/skills" });
  const { live } = profileOn({ list }, saved);
  const skills = await live.skills();
  const snapshots = { ...saved, skills };
  const shown = createProfile({ settings, run: { now: new Date(), snapshots } }).skills();
  assert.deepEqual(shown[0].explanation, { title: "Why", body: "## Part\n\nText." });
});

test("saved data of the wrong shape stops the build", () => {
  const run = { now: new Date(), snapshots: { ...saved, npm: [{}] } };
  assert.throws(() => createProfile({ settings, run }));
});

test("side quests: a tool is told by its own package and dated by its latest, whatever npm lists first", async () => {
  const registry = registryOf([
    published("@kit/new", { date: "2025-12-20" }),
    published("kit", { date: "2023-01-01" }),
    published("@kit/old", { date: "2022-01-01" }),
  ]);
  const [quest] = await profileOn({ registry }, saved).live.npm();
  assert.deepEqual([quest.name, quest.line, quest.updated], ["kit", "kit", "2025-12-20"]);
});

test("side quests: a tool joins a group by any one of its subjects", async () => {
  const [group] = settings.npm.groups;
  const npm = { ...settings.npm, groups: [{ ...group, match: ["release", "changelog"] }] };
  const data = { ...saved, npm: await profileOn({}, saved).live.npm() };
  const run = { now: new Date("2026-01-15"), snapshots: data };
  const { groups } = createProfile({ settings: { ...settings, npm }, run }).sideQuests();
  assert.deepEqual(
    groups.map(({ name, tiles }) => [name, tiles.map(({ tool }) => tool.name)]),
    [
      ["Ship", ["release-kit"]],
      ["Other", ["x", "y"]],
    ],
  );
});

test("contributions: a pull request gone stale since the last refresh leaves the page", () => {
  const pr = { repo: "a/saved", title: "feat: wait", url: "w" };
  const shownWhen = (date: string) => {
    const github = { ...saved.github, open: [{ ...pr, date }] };
    return profileOn(allDown, { ...saved, github }).contributions().repos[0].review;
  };
  assert.deepEqual([shownWhen("2025-12-01"), shownWhen("2025-06-01")], [1, 0]);
});
