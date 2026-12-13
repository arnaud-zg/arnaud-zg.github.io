// What the docs app shares between its config and its scripts: the prefixes of docs the portfolio
// serves, the repositories each one reads, where each is served, the pins, and how it speaks.
import fs from "node:fs";

import config from "../../portfolio/portfolio.config.ts";

/** `[prefix, repos]` for every prefix with at least one repository. */
export const prefixes = Object.entries(config.docs).filter(([, repos]) => repos.length > 0);

/** Every repository of every prefix, once. */
export const repos = [...new Set(prefixes.flatMap(([, list]) => list.map((r) => r.repo)))];

/** A prefix's site, from the portfolio's sites: its path and its menu line. */
export const siteOf = (prefix) => config.sites.find((s) => s.id === prefix);

/** Where a prefix is served, without the trailing slash: `/packages`, `/preview/packages`. */
export const baseOf = (prefix) => (siteOf(prefix)?.path ?? `/${prefix}/`).replace(/\/$/, "");

export const urlOf = (repo) => `https://github.com/${repo}`;

export const PIN = new URL("../docs.pin.json", import.meta.url);

/** `{ "<owner>/<name>": { ref, commit } }`: what each repository's docs are built from. */
export const pins = () => (fs.existsSync(PIN) ? JSON.parse(fs.readFileSync(PIN, "utf8")) : {});

export const say = (line) => console.info(`docs: ${line}`);

/** Stops with what went wrong and, when there is one, the command or fix that helps. */
export const fail = (line, hint) => {
  console.error(`docs: ${line}${hint ? `\n  ${hint}` : ""}`);
  process.exit(1);
};
