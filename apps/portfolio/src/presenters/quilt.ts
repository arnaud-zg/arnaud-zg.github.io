// Says the contributions of each year in words, for the design's quilt.
import type { QuiltYear } from "@arnaud-zg/design/quilt";

import type { profile } from "../profile";
import config from "../../portfolio.config";

type CareerQuilt = NonNullable<ReturnType<typeof profile.quilt>>;

const words = config.sections.quilt;
const said = (count: number) => count.toLocaleString("en-GB");

const shownOf = (
  name: string,
  { from, levels, counts, total, events }: CareerQuilt["recent"],
): QuiltYear => ({
  name,
  from,
  levels,
  counts,
  summary: words.year(said(total), events.length),
  events: events.map(({ kind, name, text, day }) => ({
    day,
    title: words.event[kind](name),
    text,
  })),
});

// "Jan 2026 – Jan 2027": short enough to stay beside the arrows on a phone.
const rangeOf = ({ from, counts }: CareerQuilt["recent"]) => {
  const last = Date.parse(from) + (counts.length - 1) * 86_400_000;
  return [Date.parse(from), last]
    .map((day) =>
      new Date(day).toLocaleDateString("en-GB", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
    )
    .join(" – ");
};

export const quiltOf = ({ total, patches, recent }: CareerQuilt) => ({
  lede: words.lede(said(total), patches[0].year),
  years: patches.map((patch) => shownOf(String(patch.year), patch)),
  recent: shownOf(rangeOf(recent), recent),
});
