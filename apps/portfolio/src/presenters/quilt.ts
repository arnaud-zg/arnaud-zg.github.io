// Says the contributions of each year in words, for the design's quilt.
import type { QuiltYear } from "@arnaud-zg/design/quilt";

import type { profile } from "../profile";
import config from "../../portfolio.config";

type CareerQuilt = NonNullable<ReturnType<typeof profile.quilt>>;

const words = config.sections.quilt;
const said = (count: number) => count.toLocaleString("en-GB");

export const quiltOf = ({ total, patches }: CareerQuilt) => ({
  lede: words.lede(said(total), patches[0].year),
  years: patches.map(({ year, levels, counts, total, events }): QuiltYear => ({
    year,
    levels,
    counts,
    summary: words.year(said(total), events.length),
    events: events.map(({ kind, name, text, day }) => ({
      day,
      title: words.event[kind](name),
      text,
    })),
  })),
});
