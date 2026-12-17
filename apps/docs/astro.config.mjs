import fs from "node:fs";
import design from "@arnaud-zg/design/starlight";
import sitemap from "@astrojs/sitemap";
import starlight from "@astrojs/starlight";
import mermaid from "astro-mermaid";
import { defineConfig } from "astro/config";
import starlightChangelogs, { makeChangelogsSidebarLinks } from "starlight-changelogs";
import starlightLinksValidator from "starlight-links-validator";
import starlightLlmsTxt from "starlight-llms-txt";
import starlightSidebarTopics from "starlight-sidebar-topics";
import starlightViewModes from "starlight-view-modes";

import pkg from "../portfolio/package.json" with { type: "json" };
import config from "../portfolio/portfolio.config.ts";
import { baseOf, prefixes } from "./scripts/docs.mjs";
import { searchOf } from "./src/search.ts";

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
// One sidebar per package: a reader in one package's docs sees its pages, and switches package at
// the top. Its changelog and older versions, not listed page by page, stay in its sidebar too.
const topics = sidebar.map((group) => ({
  label: group.label,
  link: `/${group.label}/`,
  id: group.label,
  items: group.items,
}));
const topicPages = Object.fromEntries(topics.map(({ id }) => [id, [`/${id}/**/*`]]));
const github = config.links.find((l) => l.icon === "github")?.href;
// The pages of a package's older versions, such as migration-preflight/v0.3/how-to.
const OLDER_VERSIONS = ["*/v[0-9]*", "*/v[0-9]*/**"];
// No view modes on the docs home, nor on older versions: readers there only pass through.
const VIEW_MODES_EXCLUDE = ["index", ...OLDER_VERSIONS];

// The sitemap lists a page once, at the address it counts under (src/search.ts).
const listed = (page) => {
  const path = new URL(page).pathname.slice(baseOf(prefix).length);
  const { index, canonical } = searchOf(path);
  return index && canonical === path;
};

// Served on the portfolio's origin, inside its build: arnaud-zg.github.io/<prefix>/.
export default defineConfig({
  site: config.site.url,
  base: baseOf(prefix),
  // The address pages are served at: without its slash, a link goes through a redirect.
  trailingSlash: "always",
  integrations: [
    sitemap({ filter: listed }),
    // Draws ```mermaid blocks in the browser, in the light or dark theme. Before Starlight, which
    // would otherwise show them as code.
    mermaid(),
    starlight({
      title: site?.label ?? prefix,
      description: site?.line,
      routeMiddleware: "./src/routeData.ts",
      social: github ? [{ icon: "github", label: "GitHub", href: github }] : [],
      plugins: [
        // A link to a page or #anchor that is not there fails the build.
        starlightLinksValidator(),
        // /llms.txt and its full text, so coding agents read the docs.
        // Older versions come last in the full text and stay out of the small one.
        starlightLlmsTxt({
          projectName: site?.label ?? prefix,
          description: site?.line,
          demote: OLDER_VERSIONS,
          exclude: OLDER_VERSIONS,
        }),
        starlightSidebarTopics(topics, {
          topics: topicPages,
          // Zen and presentation modes show no sidebar.
          exclude: ["/", "/zen-mode/**/*", "/presentation-mode/**/*"],
        }),
        // Each package's docs read without the frame (zen) or as slides (presentation); the docs
        // home and older versions keep the plain page.
        starlightViewModes({
          zenModeSettings: { exclude: VIEW_MODES_EXCLUDE },
          presentationModeSettings: { exclude: VIEW_MODES_EXCLUDE, splitHeadingLevel: 2 },
        }),
        starlightChangelogs(),
        design({
          site: {
            id: prefix,
            brand: config.site.brand,
            sites: config.sites,
            version: pkg.version,
            source: config.site.source,
            image: config.site.image,
          },
        }),
      ],
    }),
  ],
});
