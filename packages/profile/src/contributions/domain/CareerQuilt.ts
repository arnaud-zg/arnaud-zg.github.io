// Every year of contributions, day by day. One colour scale for all: a count weighs the same in
// every year, so the years compare at a glance.

// The contributions of each day, from 1 January on. The year under way stops at the day it was read.
export type ContributionYear = { readonly year: number; readonly counts: readonly number[] };
// As saved: the counts as one text ("0 3 12"), so a refresh changes one line, not hundreds.
export type SavedYear = { readonly year: number; readonly days: string };
// 0 for a day without contributions, then 1 to 4 by quarter of all the active days.
export type Level = 0 | 1 | 2 | 3 | 4;
export type Patch = {
  readonly year: number;
  readonly total: number;
  readonly busiest: { readonly count: number; readonly date: string };
  readonly levels: readonly Level[];
};

const DAY = 86_400_000;
const startOf = (year: number) => Date.UTC(year, 0, 1);

export const savedYearOf = ({ year, counts }: ContributionYear): SavedYear => ({
  year,
  days: counts.join(" "),
});

// Days after the one it is read on have not happened: they are not days without contributions.
export const upTo = (now: Date, { year, counts }: ContributionYear): ContributionYear => {
  const lived = Math.floor((now.getTime() - startOf(year)) / DAY) + 1;
  return { year, counts: counts.slice(0, Math.max(0, lived)) };
};

const totalOf = (counts: readonly number[]) => counts.reduce((sum, count) => sum + count, 0);

export class CareerQuilt {
  readonly #years: readonly ContributionYear[];
  readonly #cuts: readonly number[];

  constructor(saved: readonly SavedYear[]) {
    this.#years = saved
      .map(({ year, days }) => ({ year, counts: days.split(" ").map(Number) }))
      .sort((a, b) => a.year - b.year);
    const active = this.#years
      .flatMap(({ counts }) => counts)
      .filter((count) => count > 0)
      .sort((a, b) => a - b);
    this.#cuts = [0.25, 0.5, 0.75].map((share) => active[Math.floor((active.length - 1) * share)]);
  }

  // Oldest first.
  patches(): Patch[] {
    return this.#years.map(({ year, counts }) => {
      const count = Math.max(...counts);
      const date = new Date(startOf(year) + counts.indexOf(count) * DAY).toISOString().slice(0, 10);
      const levels = counts.map((one) => this.#levelOf(one));
      return { year, total: totalOf(counts), busiest: { count, date }, levels };
    });
  }

  total(): number {
    return totalOf(this.#years.map(({ counts }) => totalOf(counts)));
  }

  #levelOf(count: number): Level {
    const [quarter, half, most] = this.#cuts;
    if (count === 0) return 0;
    if (count <= quarter) return 1;
    if (count <= half) return 2;
    return count <= most ? 3 : 4;
  }
}
