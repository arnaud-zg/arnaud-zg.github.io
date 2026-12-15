// A year drawn as a patch: one column per week, Sunday on top, one stitch per day.

// What a Quilt shows of a year. `levels` start on 1 January, 0 (none) to 4 (busiest); a year under
// way has fewer than its days, and the rest are drawn as still to come.
export type QuiltYear = { year: number; levels: readonly number[]; summary: string };

// The box of one day, its gap included, in the drawing's own units.
const STEP = 10;
const DAY = 86_400_000;

// One path per level, not one element per day: 14 years are 5,000 days. Each day is a small square
// that its stroke grows and rounds; a day to come is a dot.
export const patchOf = ({ year, levels }: Pick<QuiltYear, "year" | "levels">) => {
  const start = Date.UTC(year, 0, 1);
  // In UTC, so a weekday never moves with the time zone of the machine that builds.
  const offset = new Date(start).getUTCDay();
  const days = (Date.UTC(year + 1, 0, 1) - start) / DAY;
  const drawn = ["", "", "", "", ""];
  let ahead = "";
  for (let day = 0; day < days; day++) {
    const x = Math.floor((day + offset) / 7) * STEP;
    const y = ((day + offset) % 7) * STEP;
    if (day < levels.length) drawn[levels[day]] += `M${x + 2} ${y + 2}h5v5h-5z`;
    else ahead += `M${x + 4.5} ${y + 4.5}h0`;
  }
  const weeks = Math.ceil((days + offset) / 7);
  return { width: weeks * STEP - 1, height: 7 * STEP - 1, drawn, ahead };
};
