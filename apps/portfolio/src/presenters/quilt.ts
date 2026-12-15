// Says the contributions of each year in words, for the design's quilt.
import type { QuiltYear } from "@arnaud-zg/design/quilt";

import type { profile } from "../profile";
import config from "../../portfolio.config";
import { formatDay } from "./date";

type CareerQuilt = NonNullable<ReturnType<typeof profile.quilt>>;

const words = config.sections.quilt;
const said = (count: number) => count.toLocaleString("en-GB");

export const quiltOf = ({ total, patches }: CareerQuilt) => ({
  lede: words.lede(said(total), patches[0].year),
  years: patches.map(
    ({ year, levels, counts, total, peak, peakDate, companies, merged }): QuiltYear => ({
      year,
      levels,
      counts,
      impact: words.impact({
        companies: companies.join(", "),
        merged: merged.length,
        projects: new Set(merged.map(({ repo }) => repo)).size,
      }),
      merged: merged.map(({ day, repo, title }) => ({ day, text: words.mergedInto(repo, title) })),
      summary: words.year(said(total), said(peak), formatDay(peakDate)),
    }),
  ),
});
