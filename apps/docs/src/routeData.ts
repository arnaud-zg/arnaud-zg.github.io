// Tells search engines which docs pages count, and under which address.
import { homePath } from "@arnaud-zg/design/site";
import { defineRouteMiddleware } from "@astrojs/starlight/route-data";

import config from "../../portfolio/portfolio.config";
import { searchOf } from "./search";

const home = homePath({ id: "docs", brand: config.site.brand, sites: config.sites });

export const onRequest = defineRouteMiddleware(({ locals, url, site }) => {
  const { head } = locals.starlightRoute;
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const path = url.pathname.slice(base.length);
  const { index, canonical } = searchOf(path);
  // A preview is served beside the real site: none of it is for search engines.
  if (!index || home !== "/")
    head.push({ tag: "meta", attrs: { name: "robots", content: "noindex" }, content: "" });
  const address = new URL(`${base}${canonical}`, site).href;
  for (const { tag, attrs } of head) {
    if (tag === "link" && attrs?.rel === "canonical") attrs.href = address;
    if (attrs?.property === "og:url") attrs.content = address;
    // A changelog has no words of its own for this: the site's line would stand in on each.
    const changelog = path.match(/^\/([^/]+)\/changelog\/$/)?.[1];
    if (changelog && (attrs?.name === "description" || attrs?.property === "og:description"))
      attrs.content = `What changed in each version of ${changelog}.`;
  }
});
