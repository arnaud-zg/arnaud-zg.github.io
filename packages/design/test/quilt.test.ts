import assert from "node:assert/strict";
import test from "node:test";

import { dayAt, monthsOf, openingOf, patchOf, sayDay, WEEKDAYS } from "../src/quilt.ts";

const days = (path: string) => path.split("M").length - 1;

test("quilt: a year starts on its own weekday, after as many empty cells", () => {
  // 1 January 2025 is a Wednesday: the fourth row, three cells down.
  assert.ok(patchOf({ from: "2025-01-01", levels: [4] }).drawn[4].startsWith("M2 32h"));
  assert.ok(patchOf({ from: "2023-01-01", levels: [4] }).drawn[4].startsWith("M2 2h"));
});

test("quilt: every day past is drawn once, a key one in gold instead of its level", () => {
  const events = [
    { day: 1, title: "", text: "" },
    { day: 1, title: "", text: "" },
  ];
  const { drawn, key } = patchOf({ from: "2024-01-01", levels: [0, 1, 1, 4], events });
  assert.deepEqual(drawn.map(days), [1, 1, 0, 0, 1]);
  assert.equal(days(key), 1);
});

test("quilt: a leap year that starts on a Saturday spans 54 weeks", () => {
  assert.equal(patchOf({ from: "2028-01-01", levels: [] }).width, 539);
  assert.equal(patchOf({ from: "2026-01-01", levels: [] }).width, 529);
});

test("quilt: pointing at any stitch finds its day, in every year", () => {
  for (const year of [2023, 2024, 2025, 2026, 2028]) {
    const length = year % 4 ? 365 : 366;
    for (let day = 0; day < length; day++) {
      const levels = Array.from({ length }, (_, one) => (one === day ? 4 : 0));
      const [, x, y] =
        /^M(\d+) (\d+)/.exec(patchOf({ from: `${year}-01-01`, levels }).drawn[4]) ?? [];
      assert.equal(dayAt({ from: `${year}-01-01`, x: Number(x), y: Number(y) }).day, day);
    }
  }
});

test("quilt: the empty cells before 1 January are no day", () => {
  assert.ok(dayAt({ from: "2025-01-01", x: 2, y: 2 }).day < 0);
});

test("quilt: a day is said with its figure and its date", () => {
  const words = { none: "None on {date}", one: "1 on {date}", many: "{n} on {date}" };
  assert.equal(sayDay(words, { from: "2024-01-01", day: 59, count: 1234 }), "1,234 on 29 Feb 2024");
  assert.equal(sayDay(words, { from: "2025-01-01", day: 0, count: 1 }), "1 on 1 Jan 2025");
  assert.equal(sayDay(words, { from: "2025-01-01", day: 364, count: 0 }), "None on 31 Dec 2025");
});

test("quilt: weekdays and months are named where GitHub names them", () => {
  assert.deepEqual(WEEKDAYS, ["", "Mon", "", "Wed", "", "Fri", ""]);
  const months = monthsOf("2026-01-01");
  assert.deepEqual(months.map(({ name }) => name).slice(7, 10), ["Aug", "Sep", "Oct"]);
  // 1 March 2026 is a Sunday: the first row of the tenth week.
  assert.equal(months[2].left, 90);
});

test("quilt: twelve months from any day name each month once, without one cut at the end", () => {
  const names = (from: string) => monthsOf(from).map(({ name }) => name);
  assert.deepEqual([names("2026-01-02")[0], names("2026-01-02").at(-1)], ["Feb", "Dec"]);
  assert.deepEqual([names("2026-06-15")[0], names("2026-06-15").at(-1)], ["Jul", "Jun"]);
  assert.equal(names("2026-01-01").length, 12);
});

test("quilt: twelve months across two years say each day with its own year", () => {
  const words = { none: "{date}", one: "{date}", many: "{date}" };
  assert.equal(sayDay(words, { from: "2026-01-02", day: 364, count: 0 }), "1 Jan 2027");
});

test("quilt: the days to come are drawn apart from the days lived", () => {
  const { drawn, ahead } = patchOf({ from: "2027-01-01", levels: [4] });
  assert.deepEqual([days(drawn.join("")), days(ahead)], [1, 364]);
});

test("quilt: it opens on the latest year once that has enough days of work", () => {
  const before = { counts: [1, 1, 1] };
  const opening = (counts: number[]) => openingOf({ years: [before, { counts }], enough: 2 });
  assert.deepEqual(opening([4, 0, 1]), { start: 0, view: "years" });
  // Many contributions in one day are still one day.
  assert.deepEqual(opening([400, 0, 0]), { start: 1, view: "recent" });
});

test("quilt: a first year is the only one to start from, however little it has", () => {
  assert.equal(openingOf({ years: [{ counts: [1] }], enough: 2 }).start, 0);
});
