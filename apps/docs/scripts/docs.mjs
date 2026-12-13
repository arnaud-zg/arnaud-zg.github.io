// What the docs app shares between its config and its scripts: the kinds of docs the portfolio
// serves, the repositories each one reads, where each is served, and the pins.
import fs from "node:fs";

import config from "../../portfolio/portfolio.config.ts";

/** `[prefix, repos]` for every prefix with at least one repository. */
export const kinds = Object.entries(config.docs).filter(([, repos]) => repos.length > 0);

/** Every repository of every prefix, once. */
export const repos = [...new Set(kinds.flatMap(([, list]) => list.map((r) => r.repo)))];

/** A prefix's site, from the portfolio's sites: its path and its menu line. */
export const siteOf = (kind) => config.sites.find((s) => s.id === kind);

/** Where a kind is served, without the trailing slash: `/packages`, `/preview/packages`. */
export const baseOf = (kind) => (siteOf(kind)?.path ?? `/${kind}/`).replace(/\/$/, "");

export const urlOf = (repo) => `https://github.com/${repo}`;

export const PIN = new URL("../docs.pin.json", import.meta.url);

/** `{ "<owner>/<name>": { ref, commit } }`: what each repository's docs are built from. */
export const pins = () => (fs.existsSync(PIN) ? JSON.parse(fs.readFileSync(PIN, "utf8")) : {});
