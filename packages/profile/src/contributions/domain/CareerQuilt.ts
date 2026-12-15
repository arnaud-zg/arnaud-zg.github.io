import type { PullRequest } from "./PullRequest.ts";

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

type Job = { readonly name: string; readonly start: string; readonly end?: string };
type Career = {
  saved: readonly SavedYear[];
  merged: readonly PullRequest[];
  jobs: readonly Job[];
};

const yearOf = (date: string) => Number(date.slice(0, 4));
const dayOf = (date: string) => Math.floor((Date.parse(date) - startOf(yearOf(date))) / DAY);

// One patch per year, oldest first: its days, where one worked, and what was merged. A day's level
// is 0 without contributions, then 1 to 4, on one scale for every year.
export const careerQuiltOf = ({ saved, merged, jobs }: Career) => {
  const years = saved
    .map(({ year, days }) => ({ year, counts: days.split(" ").map(Number) }))
    .sort((a, b) => a.year - b.year);
  const steps = stepsTo(Math.max(...years.map(({ counts }) => Math.max(...counts))));
  const levelOf = (count: number) =>
    count === 0 ? 0 : 1 + steps.filter((step) => count > step).length;
  const mergedIn = Map.groupBy(merged, ({ date }) => yearOf(date));

  const patches = years.map(({ year, counts }) => {
    const peak = Math.max(...counts);
    const peakDate = new Date(startOf(year) + counts.indexOf(peak) * DAY);
    const companies = jobs
      .filter(({ start, end }) => yearOf(start) <= year && (!end || yearOf(end) >= year))
      .map(({ name }) => name);
    const work = (mergedIn.get(year) ?? []).map(({ repo, title, date }) => ({
      repo,
      title,
      day: dayOf(date),
    }));
    return {
      year,
      total: sumOf(counts),
      peak,
      peakDate,
      counts,
      levels: counts.map(levelOf),
      companies,
      merged: work,
    };
  });
  return { total: sumOf(patches.map(({ total }) => total)), patches };
};
