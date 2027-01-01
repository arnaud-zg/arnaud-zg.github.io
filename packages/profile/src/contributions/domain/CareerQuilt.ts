import type { PullRequest } from "./PullRequest.ts";
import { PullRequestTitle } from "./PullRequestTitle.ts";

// Every year of contributions, day by day, on one colour scale, so the years compare at a glance.

// The contributions of each day, from 1 January on.
export type ContributionYear = { readonly year: number; readonly counts: readonly number[] };
// As saved: the counts as one text ("0 3 12"), so a refresh changes one line, not hundreds.
export type SavedYear = { readonly year: number; readonly days: string };

const DAY = 86_400_000;
const startOf = (year: number) => Date.UTC(year, 0, 1);
const sumOf = (numbers: readonly number[]) => numbers.reduce((sum, one) => sum + one, 0);

// The year under way stops today: a day to come is not a day without contributions.
export const savedYearOf = ({ year, counts }: ContributionYear, today: Date): SavedYear => {
  const lived = Math.floor((today.getTime() - startOf(year)) / DAY) + 1;
  return { year, days: counts.slice(0, Math.max(1, lived)).join(" ") };
};

// The counts above which a day is busier: each step multiplies by as much, up to the busiest day.
// A few huge days, or one very busy year, leave the others their shades.
const stepsTo = (busiest: number) => [0.25, 0.5, 0.75].map((share) => busiest ** share);

// `launched`: the day it came out, only when its maturity scorecard says it counts.
type Tool = { readonly name: string; readonly line: string; readonly launched?: string };
type Career = {
  saved: readonly SavedYear[];
  merged: readonly PullRequest[];
  tools: readonly Tool[];
};
// What made a day count: a tool of mine launched, or a fix or a feature another project merged.
export type KeyEvent = {
  readonly kind: "launch" | "merge";
  readonly name: string;
  readonly text: string;
  readonly day: number;
};

// Tests, docs and refactors are work, not events.
const KEY_KINDS: ReadonlySet<string> = new Set(["Feature", "Fix", "Performance"]);

const isoOf = (time: number) => new Date(time).toISOString().slice(0, 10);
const yearOf = (date: string) => Number(date.slice(0, 4));
const dayOf = (date: string) => Math.floor((Date.parse(date) - startOf(yearOf(date))) / DAY);

// A run of days from `from` ("2026-01-01") on. An event's `day` counts from there.
type Patch = {
  readonly from: string;
  readonly total: number;
  readonly counts: readonly number[];
  readonly levels: readonly number[];
  readonly events: readonly KeyEvent[];
};
type YearPatch = Patch & { readonly year: number };

// The twelve months up to the last day saved, cut from the patches of its year and the one before.
// Days before the first year saved had no contributions.
const recentOf = (patches: readonly YearPatch[]): Patch => {
  const latest = patches[patches.length - 1];
  const last = new Date(startOf(latest.year) + (latest.counts.length - 1) * DAY);
  const start = Date.UTC(last.getUTCFullYear() - 1, last.getUTCMonth(), last.getUTCDate() + 1);
  const days = (last.getTime() - start) / DAY + 1;
  const counts = Array.from({ length: days }, () => 0);
  const levels = [...counts];
  const events: KeyEvent[] = [];
  for (const patch of patches.slice(-2)) {
    const shift = (startOf(patch.year) - start) / DAY;
    const isIn = (day: number) => day + shift >= 0 && day + shift < days;
    patch.counts.forEach((count, day) => {
      if (!isIn(day)) return;
      counts[day + shift] = count;
      levels[day + shift] = patch.levels[day];
    });
    for (const event of patch.events)
      if (isIn(event.day)) events.push({ ...event, day: event.day + shift });
  }
  return { from: isoOf(start), total: sumOf(counts), counts, levels, events };
};

// One patch per year, oldest first: its days and its key events. A day's level is 0 without
// contributions, then 1 to 4, on one scale for every year. `recent`: the last twelve months.
export const careerQuiltOf = ({ saved, merged, tools }: Career) => {
  const years = saved
    .map(({ year, days }) => ({ year, counts: days.split(" ").map(Number) }))
    .sort((a, b) => a.year - b.year);
  const steps = stepsTo(Math.max(...years.map(({ counts }) => Math.max(...counts))));
  const levelOf = (count: number) =>
    count === 0 ? 0 : 1 + steps.filter((step) => count > step).length;
  const launches = tools.flatMap(({ name, line, launched }) =>
    launched ? [{ kind: "launch" as const, name, text: line, date: launched }] : [],
  );
  const merges = merged.flatMap(({ repo, title, date }) => {
    const { kind, title: text } = new PullRequestTitle(title).describe();
    return KEY_KINDS.has(kind) ? [{ kind: "merge" as const, name: repo, text, date }] : [];
  });
  const eventsIn = Map.groupBy([...launches, ...merges], ({ date }) => yearOf(date));

  const patches = years.map(({ year, counts }): YearPatch => {
    const events = (eventsIn.get(year) ?? []).map(({ date, ...event }): KeyEvent => ({
      ...event,
      day: dayOf(date),
    }));
    return {
      year,
      from: isoOf(startOf(year)),
      total: sumOf(counts),
      counts,
      levels: counts.map(levelOf),
      events,
    };
  });
  return { total: sumOf(patches.map(({ total }) => total)), patches, recent: recentOf(patches) };
};
