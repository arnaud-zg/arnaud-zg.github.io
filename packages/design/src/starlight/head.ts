import type { StarlightRouteData } from "@astrojs/starlight/route-data";
import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import { site } from "virtual:design/site";

import { socialTags } from "../social";

// HeadInit links this design's icon. Starlight always links one too, to a file sites do not have.
// It names no picture for shared links either: the site's goes in here.

export const onRequest = defineRouteMiddleware(({ locals, url }) => {
  const { starlightRoute: route } = locals as { starlightRoute: StarlightRouteData };
  route.head = [
    ...route.head.filter(({ attrs }) => attrs?.rel !== "shortcut icon"),
    ...socialTags(site.image, url).map((attrs) => ({ tag: "meta" as const, attrs, content: "" })),
  ];
});
