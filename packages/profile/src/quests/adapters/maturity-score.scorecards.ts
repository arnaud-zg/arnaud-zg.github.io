import { z } from "zod";

import type { Web } from "../../shared/ports/Web.ts";
import type { Scorecards } from "../ports/Scorecards.ts";

// The save file maturity-score (on npm) writes at each release of the tools.
const Save = z.object({
  subjects: z.record(
    z.string(),
    z.object({
      results: z.record(
        z.string(),
        z.object({ met: z.boolean(), stale: z.boolean().optional() }).optional(),
      ),
    }),
  ),
});

type Asked = { web: Web; save: string; quests: readonly string[] };

// Only quests met, and checked at that play: one kept from an earlier play proves nothing now.
export const maturityScorecards = ({ web, save, quests }: Asked): Scorecards => ({
  async proven() {
    const { subjects } = Save.parse(await web.json(save));
    const isMet = (results: (typeof subjects)[string]["results"]) =>
      quests.some((quest) => results[quest]?.met && !results[quest].stale);
    const scored = Object.entries(subjects).filter(([, { results }]) => isMet(results));
    return new Set(scored.map(([name]) => name));
  },
});
