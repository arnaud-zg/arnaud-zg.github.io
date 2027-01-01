// Made-up careers for the workshop's Quilt: a long one as it happens, then the edges.
import type { QuiltYear } from "@arnaud-zg/design/quilt";
import { defineVariants } from "@arnaud-zg/design/variants";

const daysIn = (year: number) => (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
const weekdayOf = (year: number, day: number) => new Date(Date.UTC(year, 0, day + 1)).getUTCDay();

// Scattered, yet the same at every build: 0 to 1 for a day of a year.
const chance = (year: number, day: number) => {
  const wave = Math.sin(year * 12.9898 + day * 78.233) * 43_758.5453;
  return wave - Math.floor(wave);
};

type Pace = (day: number) => number;
// Days at a pace, 0 (never) to 1 (always at full): quieter at weekends, bursts over some weeks.
const worked = (year: number, pace: Pace, days = daysIn(year)) =>
  Array.from({ length: days }, (_, day) => {
    const weekend = [0, 6].includes(weekdayOf(year, day));
    const burst = 0.75 + 0.5 * Math.sin(day / 17 + year);
    const effort = pace(day) * burst * (weekend ? 0.35 : 1);
    return chance(year, day) > effort * 1.4
      ? 0
      : Math.min(4, 1 + Math.floor(effort * 4 * chance(day, year)));
  });
const every = (year: number, level: number) => Array.from({ length: daysIn(year) }, () => level);

const steady =
  (pace: number): Pace =>
  () =>
    pace;
// Away from one day to another: a holiday, a leave.
const away =
  (pace: number, from: number, to: number): Pace =>
  (day) =>
    day >= from && day < to ? 0 : pace;

// A figure for each level, so a day says what its colour shows.
const countsOf = (levels: readonly number[], figures = [0, 1, 4, 9, 23]) =>
  levels.map((level) => figures[level]);

const calendar = (year: number) => ({ name: String(year), from: `${year}-01-01` });

// Said from the days drawn, so the words never contradict the picture.
const yearOf = (year: number, pace: Pace, days?: number): QuiltYear => {
  const levels = worked(year, pace, days);
  const active = levels.filter((level) => level > 0).length;
  return {
    ...calendar(year),
    levels,
    counts: countsOf(levels),
    summary: `${active} active days of ${levels.length}`,
  };
};

const launch = (day: number) => ({
  day,
  title: "Launched a-tool",
  text: "What the tool is worth to the person who installs it, in one line",
});
const merge = (day: number) => ({
  day,
  title: "Contributed to an-organisation/a-project",
  text: "A title as long as they come, so that it takes two lines",
});

// Eighteen years: a timid start, 2015 and 2016 missing, a long leave in 2022, a year at full, and
// one under way.
const longCareer: QuiltYear[] = [
  yearOf(2009, steady(0.01)),
  yearOf(2010, steady(0.05)),
  yearOf(2011, steady(0.15)),
  yearOf(2012, (day) => day / 500),
  yearOf(2013, steady(0.6)),
  yearOf(2014, (day) => 0.7 - day / 400),
  ...[2017, 2018, 2019, 2020, 2021].map((year, i) => yearOf(year, away(0.45 + i / 10, 200, 225))),
  yearOf(2022, away(0.8, 60, 240)),
  ...[2023, 2024, 2025].map((year) => yearOf(year, away(0.7, 210, 230))),
  {
    ...yearOf(2026, steady(2)),
    events: [launch(100)],
  },
  yearOf(2027, steady(0.9)),
  {
    ...yearOf(2028, (day) => 0.5 + day / 500, 250),
    // The first day, a corner; and a day with two events.
    events: [launch(0), launch(41), merge(41), merge(42), launch(230)],
  },
];

// What a year can be at most: nothing, its last day only, each level in turn, everything, and the
// widest drawing (a leap year that starts on a Saturday, 54 weeks) under the longest summary.
const drawn = (year: number, levels: number[], summary: string, busiest = 23): QuiltYear => ({
  ...calendar(year),
  levels,
  counts: countsOf(levels, [0, 1, 4, 9, busiest]),
  summary,
});
const extremes: QuiltYear[] = [
  drawn(2023, every(2023, 0), "0 contributions"),
  drawn(2024, every(2024, 0).with(-1, 4), "1 contribution, peak 1 on 31 Dec", 1),
  drawn(
    2025,
    every(2025, 0).map((_, day) => Math.floor(day / 7) % 5),
    "Every level, week by week",
  ),
  drawn(2026, every(2026, 4), "365,000 contributions, peak 1,000 on 1 Jan", 1000),
  drawn(
    2028,
    every(2028, 4).map((_, day) => (day % 2 ? 4 : 0)),
    "22,592,592,387 contributions, peak 123,456,789 on 2 Jan",
    123_456_789,
  ),
];

// The first of January of a first year: one stitch, every other day to come.
const firstDay: QuiltYear[] = [drawn(2026, [1], "1 contribution, peak 1 on 1 Jan")];

// The twelve months up to the long career's last day, 6 September 2028.
const recent: QuiltYear = {
  ...yearOf(2028, (day) => 0.5 + day / 700, 366),
  name: "Sept 2027 – Sept 2028",
  from: "2027-09-07",
  events: [launch(116), merge(365)],
};

type Career = { years: QuiltYear[]; recent?: QuiltYear };
const long: Career = { years: longCareer, recent };
// The same career on 5 January: the last twelve months come first.
const newYear: Career = {
  years: [...longCareer.slice(0, -1), yearOf(2028, steady(0.9), 5)],
  recent: { ...yearOf(2027, steady(0.9)), name: "Jan 2027 – Jan 2028", from: "2027-01-06" },
};
export const careers = {
  long,
  "new-year": newYear,
  extremes: { years: extremes },
  "first-day": { years: firstDay },
} satisfies Record<string, Career>;
export const quiltCases = defineVariants(
  { career: ["long", "new-year", "extremes", "first-day"] },
  { career: "long" },
);
