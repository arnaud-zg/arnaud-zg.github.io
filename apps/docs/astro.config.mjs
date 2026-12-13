import fs from "node:fs";
import design from "@arnaud-zg/design/starlight";
import starlight from "@astrojs/starlight";
import mermaid from "astro-mermaid";
import { defineConfig } from "astro/config";
import starlightChangelogs, { makeChangelogsSidebarLinks } from "starlight-changelogs";

import pkg from "../portfolio/package.json" with { type: "json" };
import config from "../portfolio/portfolio.config.ts";
import { baseOf, prefixes } from "./scripts/docs.mjs";

// One prefix of docs per build, chosen by scripts/site.mjs: packages, skills...
const prefix = process.env.DOCS_PREFIX ?? prefixes[0]?.[0] ?? "packages";
const site = config.sites.find((s) => s.id === prefix);

// Written by scripts/site.mjs with the pages, from every repository of the prefix.
const sidebarFile = new URL("./sidebar.json", import.meta.url);
const read = (url) => (fs.existsSync(url) ? JSON.parse(fs.readFileSync(url, "utf8")) : []);
const changelogs = read(new URL("./changelogs.json", import.meta.url));
// Each package's changelog follows its guides, before its older versions, which come last.
const sidebar = read(sidebarFile).map((group) => {
  const changelog = changelogs.find((c) => c.name === group.label);
  if (!changelog) return group;
  const link = makeChangelogsSidebarLinks([
    { type: "all", base: changelog.base, label: "Changelog" },
  ]);
  const older = group.items.filter((item) => item.label === "Older versions");
  const rest = group.items.filter((item) => !older.includes(item));
  return { ...group, items: [...rest, ...link, ...older] };
});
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
        starlightChangelogs(),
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
