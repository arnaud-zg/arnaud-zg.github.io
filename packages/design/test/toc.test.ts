import assert from "node:assert/strict";
import { test } from "node:test";

import { keepText } from "../src/starlight/toc.ts";

// A name on the page, as the browser keeps it: text inside an element, every change counted.
const nameOnPage = (words: string) => {
  const seen = { text: { data: words }, swaps: 0, writes: 0 };
  const shown = {
    get textContent(): string | null {
      return seen.text.data;
    },
    set textContent(next: string | null) {
      seen.swaps++;
      seen.text = { data: next ?? "" };
    },
    replaceChildren(text: { data: string }) {
      seen.swaps++;
      seen.text = text;
    },
  };
  let data = "";
  const text = {
    get data() {
      return data;
    },
    set data(next: string) {
      seen.writes++;
      data = next;
    },
  };
  return { seen, shown, text };
};

test("section name: each section scrolled to is named, and no node of the page is swapped", () => {
  const { seen, shown, text } = nameOnPage("Overview");
  keepText(shown, text);
  assert.equal(shown.textContent, "Overview", "the name already there stays");
  const before = seen.swaps;
  for (const section of ["Install", "Use it", "Overview"]) {
    shown.textContent = section;
    assert.equal(seen.text.data, section);
    assert.equal(shown.textContent, section);
  }
  assert.equal(seen.swaps, before);
});

test("section name: the same section again changes nothing, and no section empties it", () => {
  const { seen, shown, text } = nameOnPage("");
  keepText(shown, text);
  const before = seen.writes;
  shown.textContent = "Install";
  shown.textContent = "Install";
  assert.equal(seen.writes, before + 1);
  shown.textContent = null;
  assert.equal(shown.textContent, "");
});
