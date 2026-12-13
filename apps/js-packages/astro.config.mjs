import fs from "node:fs";
import design from "@arnaud-zg/design/starlight";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

import pkg from "../portfolio/package.json" with { type: "json" };
import config from "../portfolio/portfolio.config.ts";
import { base, REPO } from "./scripts/docs.mjs";

// Written by `starlight-importer` from the pinned docs, with the pages.
const sidebarFile = new URL("./sidebar.json", import.meta.url);
const sidebar = fs.existsSync(sidebarFile) ? JSON.parse(fs.readFileSync(sidebarFile, "utf8")) : [];

// Served at arnaud-zg.github.io/packages, the portfolio's origin, inside its build.
export default defineConfig({
  site: config.site.url,
  base,
  integrations: [
    starlight({
      title: "js-packages",
      description:
        "Small, focused TypeScript tools for monorepos: release automation, Expo, Vite and AI agents.",
      social: [{ icon: "github", label: "GitHub", href: REPO }],
      sidebar,
      plugins: [
        design({
          site: {
            id: "js-packages",
            brand: config.site.brand,
            sites: config.sites,
            version: pkg.version,
            source: config.site.source,
          },
        }),
      ],
    }),
  ],
});
