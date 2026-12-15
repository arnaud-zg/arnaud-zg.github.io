import assert from "node:assert/strict";
import test from "node:test";

import { patchOf } from "../src/quilt.ts";

const days = (path: string) => path.split("M").length - 1;

test("quilt: a year starts on its own weekday, after as many empty cells", () => {
  // 1 January 2025 is a Wednesday: the fourth row, three cells down.
  assert.ok(patchOf({ year: 2025, levels: [4] }).drawn[4].startsWith("M2 32h"));
  assert.ok(patchOf({ year: 2023, levels: [4] }).drawn[4].startsWith("M2 2h"));
});

test("quilt: every day is drawn once, those to come apart", () => {
  const { drawn, ahead } = patchOf({ year: 2024, levels: [0, 1, 1, 4] });
  assert.deepEqual(drawn.map(days), [1, 2, 0, 0, 1]);
  assert.equal(days(ahead), 362);
});

test("quilt: a leap year that starts on a Saturday spans 54 weeks", () => {
  assert.equal(patchOf({ year: 2028, levels: [] }).width, 539);
  assert.equal(patchOf({ year: 2026, levels: [] }).width, 529);
});
