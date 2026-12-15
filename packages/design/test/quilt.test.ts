import assert from "node:assert/strict";
import test from "node:test";

import { dayAt, monthsOf, patchOf, sayDay, WEEKDAYS } from "../src/quilt.ts";

const days = (path: string) => path.split("M").length - 1;

test("quilt: a year starts on its own weekday, after as many empty cells", () => {
  // 1 January 2025 is a Wednesday: the fourth row, three cells down.
  assert.ok(patchOf({ year: 2025, levels: [4] }).drawn[4].startsWith("M2 32h"));
  assert.ok(patchOf({ year: 2023, levels: [4] }).drawn[4].startsWith("M2 2h"));
});

test("quilt: every day past is drawn once, a key one in gold instead of its level", () => {
  const events = [
    { day: 1, title: "", text: "" },
    { day: 1, title: "", text: "" },
  ];
  const { drawn, key } = patchOf({ year: 2024, levels: [0, 1, 1, 4], events });
  assert.deepEqual(drawn.map(days), [1, 1, 0, 0, 1]);
  assert.equal(days(key), 1);
});

test("quilt: a leap year that starts on a Saturday spans 54 weeks", () => {
  assert.equal(patchOf({ year: 2028, levels: [] }).width, 539);
  assert.equal(patchOf({ year: 2026, levels: [] }).width, 529);
});

test("quilt: pointing at any stitch finds its day, in every year", () => {
  for (const year of [2023, 2024, 2025, 2026, 2028]) {
    const length = year % 4 ? 365 : 366;
    for (let day = 0; day < length; day++) {
      const levels = Array.from({ length }, (_, one) => (one === day ? 4 : 0));
      const [, x, y] = /^M(\d+) (\d+)/.exec(patchOf({ year, levels }).drawn[4]) ?? [];
      assert.equal(dayAt({ year, x: Number(x), y: Number(y) }).day, day);
    }
  }
});

test("quilt: the empty cells before 1 January are no day", () => {
  assert.ok(dayAt({ year: 2025, x: 2, y: 2 }).day < 0);
});

test("quilt: a day is said with its figure and its date", () => {
  const words = { none: "None on {date}", one: "1 on {date}", many: "{n} on {date}" };
  assert.equal(sayDay(words, { year: 2024, day: 59, count: 1234 }), "1,234 on 29 Feb");
  assert.equal(sayDay(words, { year: 2025, day: 0, count: 1 }), "1 on 1 Jan");
  assert.equal(sayDay(words, { year: 2025, day: 364, count: 0 }), "None on 31 Dec");
});

test("quilt: weekdays and months are named where GitHub names them", () => {
  assert.deepEqual(WEEKDAYS, ["", "Mon", "", "Wed", "", "Fri", ""]);
  const months = monthsOf(2026);
  assert.deepEqual(months.map(({ name }) => name).slice(7, 10), ["Aug", "Sep", "Oct"]);
  // 1 March 2026 is a Sunday: the first row of the tenth week.
  assert.equal(months[2].left, 90);
});
