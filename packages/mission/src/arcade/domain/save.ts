// What the mission remembers of a player between visits: the best score on each map, and the
// maps they cleared. The settings have a save of their own (settings.ts). A map's score is what
// was earned on that map, not the run's total, so the order the clock draws changes no best.
export type Save = {
  readonly best: Readonly<Partial<Record<string, number>>>; // by map id
  readonly cleared: readonly string[]; // map ids, each once
};
export const NOTHING: Save = { best: {}, cleared: [] };

// A map just ended, cleared or not.
export type Run = { readonly map: string; readonly score: number; readonly cleared: boolean };

// The save with this run in it, and whether it beat a best that was there: a first run on a map
// sets the best and beats nothing.
export const recorded = (
  save: Save,
  run: Run,
): { readonly save: Save; readonly beaten: boolean } => {
  const score = Math.max(0, run.score);
  const before = save.best[run.map];
  return {
    save: {
      best: { ...save.best, [run.map]: Math.max(score, before ?? 0) },
      cleared: run.cleared ? [...new Set([...save.cleared, run.map])] : save.cleared,
    },
    beaten: before !== undefined && score > before,
  };
};
