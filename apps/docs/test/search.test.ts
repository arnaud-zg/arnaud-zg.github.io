import assert from "node:assert/strict";
import { test } from "node:test";

import { leadOf, searchOf } from "../src/search.ts";

test("search: a guide and a whole changelog are indexed under their own address", () => {
  for (const path of ["/", "/kit/how-to/", "/kit/changelog/"])
    assert.deepEqual(searchOf(path), { index: true, canonical: path });
});

test("search: a zen or presentation page counts as the guide it copies", () => {
  for (const mode of ["zen-mode", "presentation-mode"])
    assert.deepEqual(searchOf(`/${mode}/kit/how-to/`), { index: true, canonical: "/kit/how-to/" });
});

test("search: older versions, single releases and the error page stay out", () => {
  for (const path of [
    "/kit/v0.3/",
    "/kit/v1/plugins/one/",
    "/kit/changelog/version/0-2-1/",
    "/kit/changelog/version/0-2-1...latest/",
    "/404/",
  ])
    assert.equal(searchOf(path).index, false, path);
});

test("search: a guide whose name only starts like a version is indexed", () => {
  assert.equal(searchOf("/kit/validate/").index, true);
});

test("lead: the first sentences of prose, past badges, lists, headings and code", () => {
  const page = [
    "---\ntitle: Kit\n---",
    '<div align="center">\n\n<img src="a.svg">\n\n</div>',
    "# Kit",
    "- [One](#one)",
    "```sh\nnpm install kit\n\nkit run\n```",
    "Checks **every** [migration](/docs/) with\n`kit`. It is quick.",
    "More.",
  ].join("\n\n");
  assert.equal(leadOf(page), "Checks every migration with kit. It is quick.");
});

test("lead: a sentence that announces an example stays out", () => {
  assert.equal(
    leadOf("It crashes at once. The message varies, for example:"),
    "It crashes at once.",
  );
});

test("lead: long prose stops at a whole word, within what a result shows", () => {
  const lead = leadOf("word ".repeat(60)) ?? "";
  assert.ok(lead.length <= 160);
  assert.match(lead, /word…$/);
});

test("lead: a page without prose has none", () => {
  assert.equal(leadOf("# Kit\n\n- one"), undefined);
});
