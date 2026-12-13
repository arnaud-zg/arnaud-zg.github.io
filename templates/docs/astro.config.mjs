import design from "@arnaud-zg/design/starlight";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

import { info, repo, sidebar } from "./site.config.mjs";

// An example docs site, served at arnaud-zg.github.io/docs only in pnpm preview:sites. Copy it to
// start one: pages written by hand in src/content/docs, dressed by the design plugin.
export default defineConfig({
  site: "https://arnaud-zg.github.io",
  base: "/docs",
  integrations: [
    starlight({
      title: "Example",
      description: "An example docs site: pages written by hand, dressed by the shared design.",
      social: [{ icon: "github", label: "GitHub", href: repo }],
      sidebar,
      plugins: [design({ site: info })],
    }),
  ],
});
