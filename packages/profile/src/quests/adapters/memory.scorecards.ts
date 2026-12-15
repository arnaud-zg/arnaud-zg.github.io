import type { Scorecards } from "../ports/Scorecards.ts";

export const memoryScorecards = (names: readonly string[] = []): Scorecards => ({
  proven: () => Promise.resolve(new Set(names)),
});
