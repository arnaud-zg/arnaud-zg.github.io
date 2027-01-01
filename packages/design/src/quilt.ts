// A year drawn as a patch: one column per week, Sunday on top, one stitch per day.

// What a Quilt shows of a year: a calendar one, or any twelve months. `from` is its first day
// ("2026-01-01"). `levels` start there, 0 (none) to 4 (busiest); a year under way has fewer than its
// days, and the rest are drawn faint. `counts` are the same days' figures, said one at a time under
// the pointer. `events`: what made a day count, 0 for the first day, in gold on the drawing and said
// before its figure.
export type QuiltYear = {
  name: string;
  from: string;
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

// The first day's row, in UTC, so a weekday never moves with the time zone of the machine.
const firstRowOf = (from: string) => new Date(from).getUTCDay();

const daysFrom = (from: string) => {
  const first = new Date(from);
  const next = Date.UTC(first.getUTCFullYear() + 1, first.getUTCMonth(), first.getUTCDate());
  return (next - first.getTime()) / DAY;
};
const weeksFrom = (from: string) => Math.ceil((daysFrom(from) + firstRowOf(from)) / 7);

const shortName = (date: number, part: "month" | "weekday") =>
  new Date(date).toLocaleDateString("en-GB", { [part]: "short", timeZone: "UTC" }).slice(0, 3);

// The names beside the rows, every other one, as on GitHub. 4 January 1970 was a Sunday.
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6].map((row) =>
  row % 2 ? shortName((row + 3) * DAY, "weekday") : "",
);

// Each month over the week of its first day. One that starts in the last two weeks has no room for
// its name.
export const monthsOf = (from: string) => {
  const start = new Date(from);
  const skipped = start.getUTCDate() > 1 ? 1 : 0;
  return Array.from({ length: 12 }, (_, month) => {
    const first = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + month + skipped, 1);
    const week = Math.floor(((first - start.getTime()) / DAY + firstRowOf(from)) / 7);
    return { name: shortName(first, "month"), week };
  })
    .filter(({ week }) => week < weeksFrom(from) - 2)
    .map(({ name, week }) => ({ name, left: week * STEP }));
};

// One path per level, not one element per day: 14 years are 5,000 days. Each day is a small square
// that its stroke grows and rounds. A day of `events` goes to `key`, whatever its level; a day to come
// goes to `ahead`.
export const patchOf = ({
  from,
  levels,
  events = [],
}: Pick<QuiltYear, "from" | "levels" | "events">) => {
  const offset = firstRowOf(from);
  const keyDays = new Set(events.map(({ day }) => day));
  const drawn = ["", "", "", "", ""];
  let key = "";
  let ahead = "";
  for (let day = 0; day < daysFrom(from); day++) {
    const x = Math.floor((day + offset) / 7) * STEP;
    const y = ((day + offset) % 7) * STEP;
    const stitch = `M${x + 2} ${y + 2}h5v5h-5z`;
    if (day >= levels.length) ahead += stitch;
    else if (keyDays.has(day)) key += stitch;
    else drawn[levels[day]] += stitch;
  }
  return { width: weeksFrom(from) * STEP - 1, height: 7 * STEP - 1, drawn, key, ahead };
};

// The way back, from a point of the drawing to its day, by arithmetic: no element per day, and
// nothing to search. Below 0 or past the year's days when the point is on no day.
export const dayAt = ({ from, x, y }: { from: string; x: number; y: number }) => {
  const [week, row] = [Math.floor(x / STEP), Math.floor(y / STEP)];
  return { day: week * 7 + row - firstRowOf(from), left: week * STEP, top: row * STEP };
};

export const sayDay = (
  words: QuiltDay,
  { from, day, count }: { from: string; day: number; count: number },
) => {
  const date = new Date(Date.parse(from) + day * DAY).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const text = count === 0 ? words.none : count === 1 ? words.one : words.many;
  return text.replace("{n}", count.toLocaleString("en-GB")).replace("{date}", date);
};

// Where the years begin, counted from the newest: on the latest once it has `enough` days of work,
// else on the one before. And what a Quilt opens on: that year, or the last twelve months (`recent`)
// while the latest year has little to show.
export const openingOf = ({
  years,
  enough,
}: {
  years: readonly Pick<QuiltYear, "counts">[];
  enough: number;
}): { start: number; view: "recent" | "years" } => {
  const active = years.at(-1)?.counts.filter((count) => count > 0).length ?? 0;
  if (active >= enough) return { start: 0, view: "years" };
  return { start: years.length > 1 ? 1 : 0, view: "recent" };
};
