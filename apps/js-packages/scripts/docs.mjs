// What the js-packages docs app shares between its config and its scripts: where the docs come
// from, which packages the portfolio serves, and where.
import fs from "node:fs";

import config from "../../portfolio/portfolio.config.ts";

export const REPO = "https://github.com/arnaud-zg/js-packages";

/** The js-packages entry of the portfolio's `sites`. */
export const entry = config.sites.find((s) => s.id === "js-packages");

/** The packages with docs on the site: none turns the whole site off. */
export const packages = entry && "docs" in entry ? entry.docs : [];

/** Where the docs are served, without the trailing slash: `/packages`, `/preview/packages`. */
export const base = (entry?.path ?? "/packages/").replace(/\/$/, "");

export const PIN = new URL("../docs.pin.json", import.meta.url);

/** The pinned docs: `{ ref, commit }`, or undefined before the first `pnpm docs:pin`. */
export const pinned = () =>
  fs.existsSync(PIN) ? JSON.parse(fs.readFileSync(PIN, "utf8")) : undefined;
