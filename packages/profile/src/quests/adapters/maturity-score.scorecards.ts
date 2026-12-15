import { parseSave, subjectsMeeting } from "maturity-score/save";

import type { Web } from "../../shared/ports/Web.ts";
import type { Scorecards } from "../ports/Scorecards.ts";

type Asked = { web: Web; save: string; quests: readonly string[] };

// The save file maturity-score writes at each release of the tools, read by the package itself: an
// answer kept from an earlier play does not count.
export const maturityScorecards = ({ web, save, quests }: Asked): Scorecards => ({
  async proven() {
    return new Set(subjectsMeeting(parseSave(await web.json(save)), { anyOf: quests }));
  },
});
