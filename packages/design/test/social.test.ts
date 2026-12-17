import assert from "node:assert/strict";
import { test } from "node:test";

import { socialTags } from "../src/social.ts";

const image = { path: "/social.jpg", width: 1200, height: 630, alt: "Ada, engineer" };

test("social: a shared link shows the picture from its full address, with its size and words", () => {
  assert.deepEqual(socialTags(image, "https://example.com"), [
    { property: "og:image", content: "https://example.com/social.jpg" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "Ada, engineer" },
  ]);
});

test("social: a site without a picture says nothing about one", () => {
  assert.deepEqual(socialTags(undefined, "https://example.com"), []);
});
