import type { APIRoute } from "astro";

import config from "../../portfolio.config";

// One sitemap per site: the home's, then each docs site's.
const sitemaps = config.sites.map(
  ({ path }) => `Sitemap: ${new URL(`${path}sitemap-index.xml`, config.site.url)}`,
);

export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\n\n${sitemaps.join("\n")}\n`);
