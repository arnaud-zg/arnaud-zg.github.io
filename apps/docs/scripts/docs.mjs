// What the docs app shares between its config and its scripts: the kinds of docs the portfolio
// serves, the repositories each one reads, where each is served, and the pins.
import fs from "node:fs";

import config from "../../portfolio/portfolio.config.ts";

/** `[kind, { line, repos }]` for every kind with at least one repository. */
export const kinds = Object.entries(config.docs).filter(([, { repos }]) => repos.length > 0);

/** Every repository of every kind, once. */
export const repos = [...new Set(kinds.flatMap(([, { repos }]) => repos.map((r) => r.repo)))];

/** Where a kind is served, without the trailing slash: `/packages`, `/preview/packages`. */
export const baseOf = (kind) =>
  (config.sites.find((s) => s.id === kind)?.path ?? `/${kind}/`).replace(/\/$/, "");

export const urlOf = (repo) => `https://github.com/${repo}`;

export const PIN = new URL("../docs.pin.json", import.meta.url);

/** `{ "<owner>/<name>": { ref, commit } }`: what each repository's docs are built from. */
export const pins = () => (fs.existsSync(PIN) ? JSON.parse(fs.readFileSync(PIN, "utf8")) : {});
