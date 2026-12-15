// A year drawn as a patch: one column per week, Sunday on top, one stitch per day.

// What a Quilt shows of a year. `levels` start on 1 January, 0 (none) to 4 (busiest); a year under
// way has fewer than its days, and the rest stay empty. `counts` are the same days' figures, said
// one at a time under the pointer. `events`: what made a day count, 0 for 1 January, in gold on the
// drawing and said before its figure.
export type QuiltYear = {
  year: number;
  levels: readonly number[];
  counts: readonly number[];
  summary: string;
  events?: readonly QuiltEvent[];
};
// `title` says what happened, `text` what it is worth.
export type QuiltEvent = { day: number; title: string; text: string };
// A day in words, `{n}` and `{date}` filled in.
export type QuiltDay = { none: string; one: string; many: string };

// The box of one day, its gap included, in the drawing's own units.
const STEP = 10;
const DAY = 86_400_000;

// 1 January's row, in UTC, so a weekday never moves with the time zone of the machine.
const firstRowOf = (year: number) => new Date(Date.UTC(year, 0, 1)).getUTCDay();

const shortName = (date: number, part: "month" | "weekday") =>
  new Date(date).toLocaleDateString("en-GB", { [part]: "short", timeZone: "UTC" }).slice(0, 3);

// The names beside the rows, every other one, as on GitHub. 4 January 1970 was a Sunday.
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6].map((row) =>
  row % 2 ? shortName((row + 3) * DAY, "weekday") : "",
);

// Each month over the week of its first day.
export const monthsOf = (year: number) =>
  Array.from({ length: 12 }, (_, month) => {
    const first = Date.UTC(year, month, 1);
    const day = (first - Date.UTC(year, 0, 1)) / DAY;
    return {
      name: shortName(first, "month"),
      left: Math.floor((day + firstRowOf(year)) / 7) * STEP,
    };
  });

// One path per level, not one element per day: 14 years are 5,000 days. Each day is a small square
// that its stroke grows and rounds. A day of `events` goes to `key`, whatever its level.
export const patchOf = ({
  year,
  levels,
  events = [],
}: Pick<QuiltYear, "year" | "levels" | "events">) => {
  const offset = firstRowOf(year);
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY;
  const keyDays = new Set(events.map(({ day }) => day));
  const drawn = ["", "", "", "", ""];
  let key = "";
  levels.forEach((level, day) => {
    const x = Math.floor((day + offset) / 7) * STEP;
    const y = ((day + offset) % 7) * STEP;
    const stitch = `M${x + 2} ${y + 2}h5v5h-5z`;
    if (keyDays.has(day)) key += stitch;
    else drawn[level] += stitch;
  });
  const weeks = Math.ceil((days + offset) / 7);
  return { width: weeks * STEP - 1, height: 7 * STEP - 1, drawn, key };
};

// The way back, from a point of the drawing to its day, by arithmetic: no element per day, and
// nothing to search. Below 0 or past the year's days when the point is on no day.
export const dayAt = ({ year, x, y }: { year: number; x: number; y: number }) => {
  const [week, row] = [Math.floor(x / STEP), Math.floor(y / STEP)];
  return { day: week * 7 + row - firstRowOf(year), left: week * STEP, top: row * STEP };
};

export const sayDay = (
  words: QuiltDay,
  { year, day, count }: { year: number; day: number; count: number },
) => {
  const date = new Date(Date.UTC(year, 0, day + 1)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const text = count === 0 ? words.none : count === 1 ? words.one : words.many;
  return text.replace("{n}", count.toLocaleString("en-GB")).replace("{date}", date);
};
