// The slow loop of the difficulty: a ladder, read at checkpoints, the way a kart race hands out
// items by the distance to the leader. The leader here is a par run. The player's distance from it
// picks one of four tiers, and one table per tier says what the game hands out: the band the heat
// (director.ts, the fast loop) may move in, the shortest telegraph, the safe time after a respawn,
// how many foes may aim at once, how a wave is trimmed, whether a death keeps the weapon, and what
// a crate holds. Nothing of it is ever shown. Every number lives here, so it can be tuned without
// reading the code. Tables and lookups only: no rule hides in a branch.
export type Tier = "intern" | "senior" | "staff" | "principal";
export const TIERS: readonly Tier[] = ["intern", "senior", "staff", "principal"]; // most help first
export const START: Tier = "staff"; // where a run begins; after map 1, the tier the last map ended on

// How far the run is from par, in shares of a par run: positive is behind.
export const PAR = {
  death: 0.2, // a death on this map counts a fifth of a par behind
  spare: 0.05, // each life above `lives` counts this much ahead
  lives: 2, // the lives a run starts with: more are spare
} as const;
export const distanceFromPar = (run: {
  seconds: number; // played on this map
  x: number; // the camera, in map units
  length: number; // the map's, in the same units
  par: number; // seconds a good run takes
  deaths: number; // on this map
  lives: number; // in hand
}) =>
  (run.seconds - (run.par * run.x) / run.length) / run.par +
  PAR.death * run.deaths -
  PAR.spare * (run.lives - PAR.lives);

// The ladder: the first row whose `upTo` the distance stays under.
export const LADDER: readonly { upTo: number; tier: Tier }[] = [
  { upTo: -0.1, tier: "principal" }, // ahead of par, no death
  { upTo: 0.15, tier: "staff" }, // on par
  { upTo: 0.45, tier: "senior" }, // behind, or one death
  { upTo: Infinity, tier: "intern" }, // far behind, or two deaths
];

// The tier at a checkpoint: one row towards where the distance points, never two at once.
export const tierOf = (distance: number, last: Tier | undefined): Tier => {
  const want = LADDER.find((row) => distance < row.upTo)?.tier ?? "intern";
  const from = TIERS.indexOf(last ?? want);
  const step = Math.max(-1, Math.min(1, TIERS.indexOf(want) - from));
  return TIERS[from + step] ?? want;
};

// What a crate may hold, in the order the odds are read.
export type Loot = "weapon" | "bombs" | "life" | "nothing";
export const LOOT: readonly Loot[] = ["weapon", "bombs", "life", "nothing"];

// What each tier hands out. Times in seconds. Up a tier is never easier on any column.
export const TUNING: Record<
  Tier,
  {
    heat: { floor: number; ceiling: number }; // the band the fast loop moves in
    warn: number; // the shortest telegraph before a shot or a sweep
    choiceWarn: number; // added when the telegraph asks which of two answers
    safe: number; // untouchable after a respawn
    shooters: number; // foes that may aim at the hero at once
    kinds: number; // foe kinds a wave may bring; the rest stay home
    trim: number; // foes taken off the end of each spawn group, never the last one
    keepWeapon: boolean; // a death keeps the weapon in hand
    crate: { weapon: number; bombs: number; life: number; nothing: number }; // odds, sum to 1
  }
> = {
  intern: {
    heat: { floor: 0.7, ceiling: 0.95 },
    warn: 0.55,
    choiceWarn: 0.15,
    safe: 4,
    shooters: 1,
    kinds: 1,
    trim: 1,
    keepWeapon: true,
    crate: { weapon: 0.4, bombs: 0.2, life: 0.4, nothing: 0 },
  },
  senior: {
    heat: { floor: 0.7, ceiling: 1.15 },
    warn: 0.45,
    choiceWarn: 0.12,
    safe: 3.2,
    shooters: 2,
    kinds: 2,
    trim: 1,
    keepWeapon: true,
    crate: { weapon: 0.55, bombs: 0.2, life: 0.25, nothing: 0 },
  },
  staff: {
    heat: { floor: 0.9, ceiling: 1.4 },
    warn: 0.38,
    choiceWarn: 0.1,
    safe: 2.6,
    shooters: 3,
    kinds: 3,
    trim: 0,
    keepWeapon: false,
    crate: { weapon: 0.6, bombs: 0.25, life: 0.1, nothing: 0.05 },
  },
  principal: {
    heat: { floor: 1.1, ceiling: 1.6 },
    warn: 0.32,
    choiceWarn: 0.08,
    safe: 2,
    shooters: 4,
    kinds: 3,
    trim: 0,
    keepWeapon: false,
    crate: { weapon: 0.55, bombs: 0.25, life: 0, nothing: 0.2 },
  },
};

// Assist: the one switch a player sees, in the pause menu, off by default. It leaves no mark on
// the rank or the share card.
export const ASSIST: { cap: Tier; warn: number; safe: number; speed: number; shield: number } = {
  cap: "senior", // the tier never goes above this
  warn: 0.2, // seconds added to every telegraph
  safe: 1, // seconds added to the safe time after a respawn
  speed: 0.85, // the clock runs at this share of real time
  shield: 1, // shields per checkpoint; a shield takes the first hit
};

// What a tier hands the cabinet, under Assist or not: the row, with Assist's cap and margins
// applied, so the cabinet reads one object and never does the sums.
export const handOf = (tier: Tier, assist: boolean) => {
  const cap = assist ? TIERS.indexOf(ASSIST.cap) : TIERS.length - 1;
  const capped = TIERS[Math.min(TIERS.indexOf(tier), cap)] ?? tier;
  const row = TUNING[capped];
  return {
    ...row,
    tier: capped,
    warn: row.warn + (assist ? ASSIST.warn : 0),
    safe: row.safe + (assist ? ASSIST.safe : 0),
    speed: assist ? ASSIST.speed : 1,
    shield: assist ? ASSIST.shield : 0,
  };
};
export type Hand = ReturnType<typeof handOf>;

// What a crate holds, from a roll in [0, 1): the odds read in LOOT's order.
export const crateOf = (tier: Tier, roll: number): Loot => {
  const odds = TUNING[tier].crate;
  let edge = 0;
  return LOOT.find((loot) => (edge += odds[loot]) > roll) ?? "nothing";
};

// A wave trimmed to the tier: only the first `kinds` foe kinds come, in order of appearance, and
// each group loses `trim` from its end, never its first.
export const trimWave = <S extends { readonly foe: unknown; readonly n?: number }>(
  wave: readonly S[],
  tier: Tier,
): readonly S[] => {
  const { kinds, trim } = TUNING[tier];
  const allowed = [...new Set(wave.map((s) => s.foe))].slice(0, kinds);
  return wave
    .filter((s) => allowed.includes(s.foe))
    .map((s) => ({ ...s, n: Math.max(1, (s.n ?? 1) - trim) }));
};
