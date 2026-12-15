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

// The counts that split the active days into four equal parts, the quiet ones first.
const quartersOf = (counts: readonly number[]) => {
  const active = counts.filter((count) => count > 0).sort((a, b) => a - b);
  return [0.25, 0.5, 0.75].map((share) => active[Math.floor((active.length - 1) * share)]);
};

// One patch per year, oldest first. A day's level is 0 without contributions, then 1 to 4 by
// quarter of the active days of every year together.
export const careerQuiltOf = (saved: readonly SavedYear[]) => {
  const years = saved
    .map(({ year, days }) => ({ year, counts: days.split(" ").map(Number) }))
    .sort((a, b) => a.year - b.year);
  const quarters = quartersOf(years.flatMap(({ counts }) => counts));
  const levelOf = (count: number) =>
    count === 0 ? 0 : 1 + quarters.filter((quarter) => count > quarter).length;

  const patches = years.map(({ year, counts }) => {
    const peak = Math.max(...counts);
    const peakDate = new Date(startOf(year) + counts.indexOf(peak) * DAY);
    return { year, total: sumOf(counts), peak, peakDate, levels: counts.map(levelOf) };
  });
  return { total: sumOf(patches.map(({ total }) => total)), patches };
};
