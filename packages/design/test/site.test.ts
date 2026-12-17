import assert from "node:assert/strict";
import { test } from "node:test";

import { homePath, otherSites } from "../src/site.ts";

const site = (id: string, live: boolean) => ({ id, label: id, path: `/${id}/`, line: "", live });
const sites = [site("docs", true), site("home", true), site("soon", false)];

test("site: a page links the other sites that are live, never itself nor one not deployed yet", () => {
  const linked = otherSites({ id: "docs", brand: "Ada", sites }).map(({ id }) => id);
  assert.deepEqual(linked, ["home"]);
});

test("site: the brand leads home, wherever home lives", () => {
  assert.equal(homePath({ id: "docs", brand: "Ada", sites }), "/home/");
  assert.equal(homePath({ id: "docs", brand: "Ada", sites: [] }), "/");
});
