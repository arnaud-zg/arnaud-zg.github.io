// The difficulty follows the player, never shown and never asked. A tracker reads what the
// player does (shots that land, kills, deaths, shots blocked, special moves), weighted towards
// the last half minute, into a skill. The game aims a little above it, and eases there over a
// few seconds, so it always asks a bit more than the player just gave. A death gives a little
// back at once. The floor rises with each map cleared and each minute played. The score is never
// adjusted: an easier run meets fewer foes and scores less on its own. This is the fast loop; the
// ladder in difficulty.ts is the slow one, and hands it the band it may move in.
export const HEAT = {
  start: 0.8,
  max: 1.6,
  floor: 0.7, // where it can fall back to at first
  margin: 0.12, // how far above the player it aims
  ease: 0.15, // the share of the gap closed each second
  death: 0.14, // given back at once, on a death
  creep: 0.06, // the floor rises this much for each map cleared…
  drift: 0.015, // …and for each minute played
  memory: 30, // seconds over which the past fades by half
} as const;

// Where the heat may move: the whole range until the ladder narrows it to a tier's band.
export type Band = { readonly floor: number; readonly ceiling: number };
export const OPEN: Band = { floor: HEAT.floor, ceiling: HEAT.max };

// The floor creeps up with each map and minute, and stays inside the band, with room under its
// ceiling to breathe.
export const floorOf = (maps: number, minutes: number, band: Band = OPEN) =>
  Math.max(
    band.floor,
    Math.min(band.ceiling - 0.2, HEAT.floor + maps * HEAT.creep + minutes * HEAT.drift),
  );

const ACTS = ["shot", "hit", "kill", "death", "block", "special"] as const;
export type Act = (typeof ACTS)[number];

// What the player has done lately, each count fading by half every `memory` seconds.
export class Tracker {
  private counts: Record<Act, number> = {
    shot: 0,
    hit: 0,
    kill: 0,
    death: 0,
    block: 0,
    special: 0,
  };
  private span = 0; // seconds, faded the same way

  observe(act: Act, n = 1) {
    this.counts[act] += n;
  }

  tick(dt: number) {
    const keep = 0.5 ** (dt / HEAT.memory);
    for (const act of ACTS) this.counts[act] *= keep;
    this.span = this.span * keep + dt;
  }

  // A skill around 1: about where the game starts for a player who hits half their shots, kills
  // a foe every few seconds and does not die.
  skill() {
    const c = this.counts;
    const minutes = Math.max(0.25, this.span / 60);
    const accuracy = c.hit / Math.max(4, c.shot);
    const kills = Math.min(30, c.kill / minutes);
    return (
      0.45 +
      accuracy * 0.5 +
      kills / 60 +
      Math.min(6, c.special + c.block * 0.3) * 0.03 -
      (c.death / minutes) * 0.6
    );
  }
}

// The next heat: towards the player's skill plus the margin, eased, kept inside the band.
export const heatToward = (heat: number, skill: number, band: Band, dt: number) => {
  const target = Math.max(band.floor, Math.min(band.ceiling, skill + HEAT.margin));
  return heat + (target - heat) * Math.min(1, dt * HEAT.ease);
};
export const afterDeath = (heat: number, floor: number) => Math.max(floor, heat - HEAT.death);

// What a level of heat does to the foes: how often they fire, how fast their shots fly, how
// long they warn before they do, whether a wave brings one more, how long the boss rests, how
// many may take aim at once, how tough they are, how true they aim and how fast waves come.
// `level` puts the heat between 0 (the floor at first) and 1 (the most it can be). The ladder's
// hand (difficulty.ts) sets the shortest telegraph and the most shooters; alone, heat has the run
// of the whole range.
export const levelOf = (heat: number) =>
  Math.max(0, Math.min(1, (heat - HEAT.floor) / (HEAT.max - HEAT.floor)));
export type Caps = {
  readonly warn: number;
  readonly choiceWarn: number;
  readonly shooters: number;
};
export const UNCAPPED: Caps = { warn: 0, choiceWarn: 0, shooters: 4 };
export const tuningOf = (heat: number, caps: Caps = UNCAPPED) => {
  const level = levelOf(heat);
  const warn = Math.max(caps.warn, 0.36, 0.55 / Math.sqrt(heat)); // never quicker than a reflex
  return {
    fire: heat, // divides the time between shots
    bullet: 0.8 + 0.25 * heat,
    warn,
    choice: warn + caps.choiceWarn, // the telegraph when the answer is one of two
    extra: Math.max(0, heat - 1.05), // the chance a spawn brings one more
    rest: 1 / heat,
    bug: 0.85 + 0.2 * heat,
    shooters: Math.min(caps.shooters, 1 + Math.round(level * 3)), // foes aiming at once: 1 to 4
    tough: 0.7 + 0.65 * level, // multiplies the foes' health
    boss: 0.85 + 0.35 * level, // multiplies the turret's and the boss's
    jitter: 0.14 * (1 - Math.min(1, level * 2.5)), // radians a foe's aim strays, at ease
    pace: 1.25 - 0.4 * level, // multiplies the time between the foes of a wave
    repeat: level > 0.5, // whether the boss may use the same attack twice in a row
  };
};
export type Tuning = ReturnType<typeof tuningOf>;
export const toughen = (hp: number, by: number) => Math.max(1, Math.round(hp * by));

// Help for a player stuck in one place, as an arcade gives: the second death in the same spot
// drops a supply crate where they come back, the third also brings the heat down to its floor;
// each one keeps them safe a little longer on their return, on top of the safe time the ladder's
// tier gives. A spot is a lock, or a stretch of the map between two.
export const mercyOf = (deathsHere: number) => ({
  supply: deathsHere >= 2,
  calm: deathsHere >= 3,
  safe: Math.min(1.6, Math.max(0, deathsHere - 1) * 0.8), // seconds untouchable, added
});
export class Spots {
  private deaths = new Map<string, number>();
  die(spot: string) {
    const n = (this.deaths.get(spot) ?? 0) + 1;
    this.deaths.set(spot, n);
    return n;
  }
}
export const spotOf = (lock: number | undefined, x: number) =>
  lock === undefined ? `x${Math.floor(x / 240)}` : `lock${lock}`;

// The boss's next attack: at random from its phase, but at ease never the same twice in a row.
export const nextAttack = <A>(
  attacks: readonly A[],
  last: A | undefined,
  repeat: boolean,
  roll: number,
) => {
  const pool = repeat || attacks.length < 2 ? attacks : attacks.filter((a) => a !== last);
  const from = pool.length ? pool : attacks;
  return from.at(Math.min(from.length - 1, Math.floor(roll * from.length)));
};
