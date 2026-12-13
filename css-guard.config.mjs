// What `pnpm check` and `pnpm build` hold the design system's CSS to. Read by css-guard.
// @ts-check
import { defineConfig } from "@arnaud-zg/css-guard";

export default defineConfig({
  preset: "recommended",
  styles: {
    source: "packages/design/src",
    sites: ["apps/portfolio/src", "apps/js-packages/src"],
    // Document-wide states: the theme, a view transition, Starlight's page.
    globalStates: [
      "html",
      ":root",
      ".theming",
      /^\.arrived[\w-]*$/,
      ".page",
      /^\[data-theme[^\]]*\]$/,
    ],
  },
  budget: {
    // The js-packages docs build into the portfolio, under /js-packages/.
    sites: { portfolio: "apps/portfolio/dist" },
    // Pagefind's search index ships no page of ours.
    skip: ["pagefind"],
  },
});
