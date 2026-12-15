import { z } from "zod";

import type { Web } from "../../shared/ports/Web.ts";
import type { CodeHost } from "../ports/CodeHost.ts";

const API = "https://api.github.com";
const Found = z.object({
  items: z.array(
    z.object({
      repository_url: z.string(),
      title: z.string(),
      html_url: z.string(),
      created_at: z.string(),
      closed_at: z.string().nullable(),
    }),
  ),
});
const Repository = z.object({ description: z.string().nullable() });
const Pull = z.object({ additions: z.number(), deletions: z.number() });
const Closing = z.object({
  data: z.record(
    z.string(),
    z
      .object({
        closingIssuesReferences: z.object({
          nodes: z.array(
            z.object({ url: z.string(), author: z.object({ login: z.string() }).nullable() }),
          ),
        }),
      })
      .nullable(),
  ),
});

const Years = z.object({
  data: z.object({
    user: z.object({
      contributionsCollection: z.object({ contributionYears: z.array(z.number()) }),
    }),
  }),
});

type State = "merged" | "open";

// The profile's heading, "10,494 contributions in the last year": GitHub's own count, which the
// API undercounts when private work sits in an organisation behind single sign-on.
const LAST_YEAR = /([\d,]+)\s+contributions?\s+in the last year/;

// A year's calendar: each day is a cell, its count in the tooltip that names the cell.
const CELL = /data-date="([\d-]+)" id="([\w-]+)"/g;
const TOOLTIP = /for="([\w-]+)"[^>]*>(No|[\d,]+) contributions? on/g;
const YEAR_TOTAL = /([\d,]+)\s+contributions?\s+in \d{4}/;

const numberOf = (text: string) => (text === "No" ? 0 : Number(text.replaceAll(",", "")));

// The total beside the calendar proves the reading: a day missed or misread fails the refresh.
const countsIn = (page: string, year: number): number[] => {
  const text = page.replace(/\s+/g, " ");
  const said = new Map([...text.matchAll(TOOLTIP)].map(([, id, count]) => [id, numberOf(count)]));
  const counts = [...text.matchAll(CELL)]
    .sort(([, a], [, b]) => a.localeCompare(b))
    .map(([, , id]) => said.get(id) ?? NaN);
  const total = YEAR_TOTAL.exec(text)?.[1];
  const sum = counts.reduce((all, count) => all + count, 0);
  if (!counts.length || !total || sum !== numberOf(total)) {
    throw new Error(`the contributions of ${year} could not be read day by day`);
  }
  return counts;
};

// `web` reaches the API; `site` reads github.com's pages as a visitor does.
export const githubHost = (web: Web, site: Web = web): CodeHost => {
  const pullRequests = async (
    state: State,
    { author, outside }: { author: string; outside: string[] },
  ) => {
    const excluded = outside.map((owner) => `-user:${owner}`).join(" ");
    const query = encodeURIComponent(`author:${author} type:pr is:${state} is:public ${excluded}`);
    const found = await web.json(`${API}/search/issues?q=${query}&per_page=100`);
    return Found.parse(found).items.map((item) => ({
      repo: item.repository_url.replace(`${API}/repos/`, ""),
      title: item.title,
      url: item.html_url,
      date: (state === "merged" ? item.closed_at : null) ?? item.created_at,
    }));
  };

  return {
    mergedPullRequests: (asked) => pullRequests("merged", asked),
    openPullRequests: (asked) => pullRequests("open", asked),

    // REST does not say which issues a pull request closes: GraphQL does, all in one query.
    async issuesClosedBy(urls) {
      if (!urls.length) return {};
      const asked = urls.map(
        (url, at) =>
          `p${at}: resource(url: ${JSON.stringify(url)}) { ... on PullRequest {
            closingIssuesReferences(first: 10) { nodes { url author { login } } } } }`,
      );
      const { data } = Closing.parse(
        await web.json(`${API}/graphql`, { query: `query { ${asked.join("\n")} }` }),
      );
      const issuesOf = (at: number) =>
        (data[`p${at}`]?.closingIssuesReferences.nodes ?? []).map(({ url, author }) => ({
          url,
          author: author?.login ?? "",
        }));
      return Object.fromEntries(urls.map((url, at) => [url, issuesOf(at)]));
    },

    async repository(name) {
      const found = Repository.parse(await web.json(`${API}/repos/${name}`));
      return { description: found.description ?? "" };
    },

    async linesOf(url) {
      const path = url.replace("https://github.com/", "").replace("/pull/", "/pulls/");
      const { additions, deletions } = Pull.parse(await web.json(`${API}/repos/${path}`));
      return [additions, deletions];
    },

    async contributionsInLastYear(user) {
      const page = await site.text(
        `https://github.com/users/${encodeURIComponent(user)}/contributions`,
      );
      const found = LAST_YEAR.exec(page.replace(/\s+/g, " "))?.[1];
      if (!found) throw new Error(`no contributions count on ${user}'s profile`);
      return numberOf(found);
    },

    async contributionYears(user) {
      const login = JSON.stringify(user);
      const query = `query { user(login: ${login}) { contributionsCollection { contributionYears } } }`;
      const { data } = Years.parse(await web.json(`${API}/graphql`, { query }));
      const profile = `https://github.com/users/${encodeURIComponent(user)}/contributions`;
      const years = data.user.contributionsCollection.contributionYears.toSorted((a, b) => a - b);
      return Promise.all(
        years.map(async (year) => {
          const page = await site.text(`${profile}?from=${year}-01-01&to=${year}-12-31`);
          return { year, counts: countsIn(page, year) };
        }),
      );
    },
  };
};
