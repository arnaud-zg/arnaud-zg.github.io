import fs from "node:fs";
import design from "@arnaud-zg/design/starlight";
import starlight from "@astrojs/starlight";
import mermaid from "astro-mermaid";
import { defineConfig } from "astro/config";

import pkg from "../portfolio/package.json" with { type: "json" };
import config from "../portfolio/portfolio.config.ts";
import { baseOf, prefixes } from "./scripts/docs.mjs";

// One prefix of docs per build, chosen by scripts/site.mjs: packages, skills...
const prefix = process.env.DOCS_PREFIX ?? prefixes[0]?.[0] ?? "packages";
const site = config.sites.find((s) => s.id === prefix);

// Written by scripts/site.mjs with the pages, from every repository of the prefix.
const sidebarFile = new URL("./sidebar.json", import.meta.url);
const sidebar = fs.existsSync(sidebarFile) ? JSON.parse(fs.readFileSync(sidebarFile, "utf8")) : [];
const github = config.links.find((l) => l.icon === "github")?.href;

// Served on the portfolio's origin, inside its build: arnaud-zg.github.io/<prefix>/.
export default defineConfig({
  site: config.site.url,
  base: baseOf(prefix),
  integrations: [
    // Draws ```mermaid blocks in the browser, in the light or dark theme. Before Starlight, which
    // would otherwise show them as code.
    mermaid(),
    starlight({
      title: site?.label ?? prefix,
      description: site?.line,
      social: github ? [{ icon: "github", label: "GitHub", href: github }] : [],
      sidebar,
      plugins: [
        design({
          site: {
            id: prefix,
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
