import assert from "node:assert/strict";
import { test } from "node:test";

import config from "../portfolio.config.ts";
import { structuredDataOf } from "../src/presenters/structured-data.ts";

const data = structuredDataOf(
  config,
  { role: "Engineer", company: "Acme" },
  "/_astro/portrait.avif",
);

test("structured data: the site, then the profile page of the person it is about", () => {
  const [website, page] = JSON.parse(JSON.stringify(data["@graph"]));
  assert.equal(website["@type"], "WebSite");
  assert.equal(page["@type"], "ProfilePage");
  assert.equal(page.isPartOf["@id"], website["@id"]);
  assert.equal(website.publisher["@id"], page.mainEntity["@id"]);
  assert.equal(page.mainEntity.name, config.name);
  assert.equal(page.mainEntity.jobTitle, "Engineer");
  assert.equal(page.mainEntity.worksFor.name, "Acme");
  assert.deepEqual(
    page.mainEntity.sameAs,
    config.links.map(({ href }) => href),
  );
});

test("structured data: addresses are whole, and match the home page's canonical one", () => {
  const [website, page] = JSON.parse(JSON.stringify(data["@graph"]));
  assert.equal(website.url, "https://arnaud-zg.github.io/");
  assert.equal(page.url, website.url);
  assert.equal(page.mainEntity.image, "https://arnaud-zg.github.io/_astro/portrait.avif");
});

test("structured data: no email address", () => {
  assert.doesNotMatch(JSON.stringify(data), /@[\w-]+\.\w|mailto|"email"/);
});
