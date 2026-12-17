// How a map breathes. A pure model of its tension curve, read from its events at par pace; the
// half bar every spawn sits on; the beat the boss rests on; and the six assertions a map passes
// before it ships (docs/design.md, "The pacing test"). The test reads it, the cabinet times its
// waves and the boss's rests with it, and the level files take their beat from it. Units: stage pixels along the map
// ("units"), seconds of a par run, and bars of the map's song (music/domain/song.ts). Every
// number lives here, named, or in a level file.
import type { Tune } from "../../music/domain/song.ts";
import type { Colleague } from "./levels/catalog/colleagues.ts";
import type { FoeKind, MapEvent, MissionMap, Spawn } from "./map.ts";
import { BAR, barOf, CYCLE } from "../../music/domain/song.ts";
import { COLLEAGUES } from "./levels/catalog/colleagues.ts";
import { EXERCISES } from "./levels/catalog/exercises.ts";

// ── The beat ───────────────────────────────────────────────────────────────────────────────────
export const HALF = 0.5; // the grid, in bars: every gap and delay is a multiple of half a bar
export const BEAT = 1 / 4; // a quarter bar, two steps: the grid the boss's live rest lands on
export const TOLERANCE = 0.02; // seconds a gap or a delay may sit off the grid
export const RESTS = [1, 0.75, 0.5] as const; // bars a boss phase may rest, by phase

// The beat a level is written on, in seconds: `gap: half`, `delay: 2 * bar`.
export const beatsOf = (tune: Tune) => {
  const bar = barOf(tune);
  return { bar, half: bar * HALF };
};

// When a spawn's foes enter, in seconds after it fires: the delay, then one every gap. The heat's
// pace (director.ts) stretches both, and each lands back on the nearest half bar, never closer
// than one: a wave at ease spreads by whole half bars and stays on the beat.
export const spawnTimesOf = (s: Spawn, { half, pace = 1 }: { half: number; pace?: number }) => {
  const snap = (seconds: number) => Math.round((seconds * pace) / half) * half;
  const delay = snap(s.delay ?? 0);
  const gap = Math.max(half, snap(s.gap ?? half));
  return Array.from({ length: s.n ?? 1 }, (_, i) => delay + i * gap);
};

// The boss's rest before its next attack, in seconds: the phase's bars at the boss's tempo, the
// heat's rest scale on top, on the nearest beat and never under half a bar.
export const restOf = ({ bars, bar, scale = 1 }: { bars: number; bar: number; scale?: number }) =>
  Math.max(HALF, Math.round((bars * scale) / BEAT) * BEAT) * bar;

// ── A par run ──────────────────────────────────────────────────────────────────────────────────
export const STAGE = 320; // units the camera shows on a desktop; an event fires when the right edge reaches its `at`
export const HERO = 0.38; // where the camera keeps the hero, as a share of the stage from its left
const AHEAD = Math.round(STAGE * (1 - HERO)); // units from the hero to the right edge: a thing at x is met when the edge is at x + AHEAD
export const PAR = {
  walk: 56, // units a second over a free stretch: the hero sprints at 74 and stops for what it finds
  crate: 3, // seconds to open a crate and take what falls out
  mate: 2, // to shoot a teammate free
  prop: 1, // to pick a prop up
  answer: 5, // per question on a whiteboard, a console or a terminal; the fight waits
  colleague: 3, // to hear a colleague out
  chute: 3, // between a lock's parachutes (the cabinet drops the first 2 s in), and from the last to its crate opened
  turret: 10, // the mid-boss stands this long
  loop: 1.5, // how much longer a foe lives where every shot waits for its build (a `loop` zone)
  boss: 45, // the boss fight, for the par check
} as const;
export const LIFE: Readonly<Record<FoeKind, number>> = { bug: 2, robot: 4, drone: 5 }; // seconds a foe lives at par, from the edge to its fall
export const WEIGHT: Readonly<Record<FoeKind, number>> = { bug: 0.5, robot: 1, drone: 1 }; // what each adds to the pressure
export const TURRET = 2.5; // what the mid-boss adds while it stands
export const STEPS = [0, 1.5, 4] as const; // pressure above which the intensity reads 1, 2, 3
export const SCOPE = 1; // seconds after a scope change before its extra foes arrive

// The rules a map's curve must hold, from docs/design.md.
export const RULES = {
  peaks: 3, // before the boss
  valley: CYCLE / BAR, // bars at 0 after each peak: one cycle of the song
  plateau: 45, // seconds above 1 at most, in one stretch (Valve's relax of 30 to 45 s)
  breather: { min: 8, max: 12 }, // seconds at 0 right before the boss
  behind: 4, // one spawn in this many comes from the left
  opening: 8, // bars before anything reads above 1: the ki stretch teaches one key at a time
} as const;

export type Intensity = 0 | 1 | 2 | 3; // exploring, foes in sight, a fight, a set piece or the boss (the song's scale)
const LEVELS: readonly Intensity[] = [0, 1, 2, 3];
export type Sample = {
  readonly seconds: number;
  readonly at: number;
  readonly intensity: Intensity;
}; // `at`: the right edge, in units
export type Run = { readonly intensity: Intensity; readonly from: number; readonly to: number }; // seconds
export type Peak = Run & { readonly valley: number }; // seconds at 0 that follow it, before the next peak or the boss
export type OffBeat = {
  readonly at: number;
  readonly foe: FoeKind;
  readonly field: "gap" | "delay";
  readonly value: number;
};

// The pressure foes put on the hero, into the song's four levels.
export const pressureOf = (foes: readonly FoeKind[]) => foes.reduce((n, k) => n + WEIGHT[k], 0);
export const intensityOf = (pressure: number): Intensity =>
  LEVELS[STEPS.filter((step) => pressure > step).length] ?? 0;
// A secret the breather may hold: a prop, a teammate, or a crate up on a ledge.
export const isSecret = (e: MapEvent) =>
  e.kind === "prop" || e.kind === "mate" || (e.kind === "crate" && e.h !== undefined);

type Stop = { readonly at: number; readonly seconds: number; readonly hold: boolean }; // the right edge where the run stops; a hold applies past it only
type Alive = { readonly from: number; readonly to: number; readonly weight: number };

type Lock = Extract<MapEvent, { kind: "lock" }>;
const locksOf = (map: MissionMap) => map.events.filter((e): e is Lock => e.kind === "lock");
// Whether a thing at x waits inside a lock's arena: the hero finds it while the camera holds.
const inArena = (e: MapEvent, locks: readonly Lock[]) => {
  const x = "x" in e ? e.x : undefined;
  return x !== undefined && locks.some((l) => l.at <= e.at && x <= l.x && x >= l.x - STAGE);
};
// Where the hero meets what an event places: at its x, or where it fires.
const metAt = (e: MapEvent, locks: readonly Lock[]) => {
  if (!("x" in e) || e.x === undefined) return e.at;
  const lock = locks.find((l) => inArena(e, [l]));
  return lock ? lock.x : e.x + AHEAD;
};
const colleagueOf = (id: keyof typeof COLLEAGUES): Colleague => COLLEAGUES[id];
const answersOf = (id: keyof typeof EXERCISES) => EXERCISES[id].steps.length * PAR.answer;
// Seconds a stop costs; nothing inside an arena, where the fight already holds the camera.
const costOf = (e: MapEvent, locks: readonly Lock[]): number => {
  if (inArena(e, locks)) return 0;
  switch (e.kind) {
    case "crate":
      return PAR.crate;
    case "mate":
      return PAR.mate;
    case "prop":
      return PAR.prop;
    case "exercise":
      return answersOf(e.id);
    case "colleague": {
      const { review } = colleagueOf(e.id);
      return review === undefined ? PAR.colleague : answersOf(review);
    }
    case "incident":
      return e.x === undefined ? answersOf(e.id) : 0; // a kiosk opens only while production is still down
    default:
      return 0;
  }
};

// Walks a map at par: the right edge moves at walking pace, stops for what the hero finds, and
// holds at each lock until its wave is down. Returns the clock, its inverse, and who is alive when.
const walk = (map: MissionMap) => {
  const { half } = beatsOf(map.music);
  const locks = locksOf(map);
  const stops: Stop[] = map.events
    .filter((e) => costOf(e, locks) > 0)
    .map((e) => ({ at: metAt(e, locks), seconds: costOf(e, locks), hold: false }));
  const clock = (at: number) =>
    Math.max(0, at - STAGE) / PAR.walk +
    stops.reduce(
      (n, s) => n + (s.hold ? (s.at < at ? s.seconds : 0) : s.at <= at ? s.seconds : 0),
      0,
    );
  const alive: Alive[] = [];
  const loops = map.events.filter((e) => e.kind === "loop");
  // A foe lives longer where the hero's gun is the CI cannon.
  const lifeOf = (foe: FoeKind, at: number) =>
    LIFE[foe] * (loops.some((l) => l.from <= at - AHEAD && at - AHEAD <= l.to) ? PAR.loop : 1);
  const enter = (s: Spawn, fire: number, at: number) =>
    spawnTimesOf(s, { half }).map((t) => {
      const from = fire + t;
      alive.push({ from, to: from + lifeOf(s.foe, at), weight: WEIGHT[s.foe] });
      return from + lifeOf(s.foe, at);
    });
  let boss = 0;
  for (const e of map.events) {
    const fire = clock(e.at);
    if (e.kind === "spawn") enter(e.spawn, fire, e.at);
    else if (e.kind === "lock") {
      const arrival = clock(e.x);
      const ends = e.wave.flatMap((s) => enter(s, fire, e.x));
      if (e.turret !== undefined) {
        alive.push({ from: arrival, to: arrival + PAR.turret, weight: TURRET });
        ends.push(arrival + PAR.turret);
      }
      if (e.chutes) ends.push(fire + 2 + PAR.chute * e.chutes);
      stops.push({ at: e.x, seconds: Math.max(0, Math.max(...ends) - arrival), hold: true });
    } else if (e.kind === "colleague") {
      const extra = colleagueOf(e.id).extra ?? 0;
      if (extra)
        alive.push({
          from: fire + SCOPE,
          to: fire + SCOPE + LIFE.robot,
          weight: extra * WEIGHT.robot,
        });
    } else if (e.kind === "boss") boss = fire;
  }
  const sorted = [...stops].sort((a, b) => a.at - b.at);
  // The right edge at a time: between stops it walks, inside one it waits.
  const edgeAt = (t: number) => {
    let [at, time] = [STAGE, 0];
    for (const s of sorted) {
      const travel = (s.at - at) / PAR.walk;
      if (time + travel >= t) return at + (t - time) * PAR.walk;
      [time, at] = [time + travel, s.at];
      if (time + s.seconds >= t) return at;
      time += s.seconds;
    }
    return at + (t - time) * PAR.walk;
  };
  const pressureAt = (t: number) =>
    alive.reduce((n, a) => n + (a.from <= t && t < a.to ? a.weight : 0), 0);
  // The most pressure inside a window: at its start, or when a foe enters during it.
  const pressureIn = (from: number, to: number) =>
    Math.max(
      pressureAt(from),
      ...alive.filter((a) => a.from > from && a.from < to).map((a) => pressureAt(a.from)),
    );
  const met = (e: MapEvent) => clock(metAt(e, locks));
  return { clock, edgeAt, pressureIn, boss, met };
};

// The curve: one sample every half bar from the first step to the boss. The intensity reads the
// pressure, and once the last foe falls it comes down one step a bar, the way Left 4 Dead relaxes.
export const curveOf = (map: MissionMap): readonly Sample[] => {
  const { bar, half } = beatsOf(map.music);
  const run = walk(map);
  const samples: Sample[] = [];
  let [held, since]: [Intensity, number] = [0, 0];
  for (let t = 0; t <= run.boss; t += half) {
    const now = intensityOf(run.pressureIn(t, t + half));
    if (now >= held) [held, since] = [now, t];
    const faded = Math.max(0, held - Math.floor((t - since) / bar));
    const intensity = LEVELS[Math.max(now, faded)] ?? 0;
    if (intensity === 0) held = 0;
    samples.push({ seconds: t, at: run.edgeAt(t), intensity });
  }
  return samples;
};

// Stretches of one intensity, in seconds; the last one ends where the boss begins.
export const runsOf = (curve: readonly Sample[], half: number, end: number): readonly Run[] =>
  curve.reduce<Run[]>((runs, s) => {
    const last = runs.at(-1);
    const to = Math.min(s.seconds + half, end);
    if (last && last.intensity === s.intensity) runs[runs.length - 1] = { ...last, to };
    else runs.push({ intensity: s.intensity, from: s.seconds, to });
    return runs;
  }, []);

const span = (r: Run) => r.to - r.from;
// Neighbouring runs at or above a level, merged: a peak is a stretch at 2 or more.
const above = (runs: readonly Run[], level: Intensity) =>
  runs.reduce<Run[]>((out, r) => {
    const last = out.at(-1);
    if (r.intensity < level) return out;
    if (last && last.to === r.from) out[out.length - 1] = { ...last, to: r.to };
    else out.push(r);
    return out;
  }, []);

export type Report = {
  readonly id: string;
  readonly bar: number;
  readonly curve: readonly Sample[];
  readonly runs: readonly Run[];
  readonly peaks: readonly Peak[]; // before the boss
  readonly plateau: number; // the longest stretch above 1, seconds
  readonly breather: { readonly seconds: number; readonly secret: boolean };
  readonly opening: number; // bars before the curve first reads above 1
  readonly offBeat: readonly OffBeat[];
  readonly rests: readonly number[]; // bars, by phase
  readonly behind: { readonly left: number; readonly total: number; readonly first: boolean }; // `first`: the map's first spawn comes from behind
  readonly par: number; // seconds the model's run takes, boss included
  readonly passes: Readonly<Record<CheckId, boolean>>;
};

// The six assertions, each in one sentence a reader can check.
export type CheckId = "peaks" | "plateau" | "breather" | "beat" | "rests" | "behind";
export const CHECKS: readonly {
  readonly id: CheckId;
  readonly says: string;
  readonly holds: (r: Omit<Report, "passes">) => boolean;
}[] = [
  {
    id: "peaks",
    says: `at least ${RULES.peaks} peaks before the boss, each followed by a valley of one cycle or more`,
    holds: (r) =>
      r.peaks.length >= RULES.peaks &&
      r.peaks.every((p) => p.valley >= RULES.valley * r.bar - 1e-9),
  },
  {
    id: "plateau",
    says: `no stretch above intensity 1 longer than ${RULES.plateau} seconds`,
    holds: (r) => r.plateau <= RULES.plateau,
  },
  {
    id: "breather",
    says: `a breather of ${RULES.breather.min} to ${RULES.breather.max} seconds before the boss, with a secret in it`,
    holds: (r) =>
      r.breather.seconds >= RULES.breather.min - 1e-9 &&
      r.breather.seconds <= RULES.breather.max + 1e-9 &&
      r.breather.secret,
  },
  {
    id: "beat",
    says: `every gap and delay within ${TOLERANCE} s of a multiple of half a bar`,
    holds: (r) => r.offBeat.length === 0,
  },
  {
    id: "rests",
    says: `every boss phase rests ${RESTS.join(", ")} bars`,
    holds: (r) => r.rests.every((rest) => RESTS.some((ok) => Math.abs(ok - rest) < 1e-9)),
  },
  {
    id: "behind",
    says: `one spawn in ${RULES.behind} from the left, and never the first spawn of the map`,
    holds: (r) => r.behind.left * RULES.behind >= r.behind.total && !r.behind.first,
  },
];

const spawnsOf = (map: MissionMap) =>
  map.events.flatMap((e) =>
    e.kind === "spawn"
      ? [{ at: e.at, s: e.spawn }]
      : e.kind === "lock"
        ? e.wave.map((s) => ({ at: e.at, s }))
        : [],
  );

// Everything the test asserts, from one walk of the map.
export const pacingReport = (map: MissionMap): Report => {
  const { bar, half } = beatsOf(map.music);
  const curve = curveOf(map);
  const run = walk(map);
  const end = run.boss;
  const runs = runsOf(curve, half, end);
  const hot = above(runs, 2);
  const peaks = hot.map((p, i): Peak => {
    const next = hot.at(i + 1)?.from ?? end;
    const valley = runs.filter((r) => r.intensity === 0 && r.from >= p.to && r.to <= next);
    return { ...p, valley: Math.max(0, ...valley.map(span)) };
  });
  const last = runs.at(-1);
  const breatherSeconds = last && last.intensity === 0 ? span(last) : 0;
  const secret = map.events.some(
    (e) => isSecret(e) && last !== undefined && run.met(e) >= last.from && run.met(e) <= end,
  );
  const first = curve.find((s) => s.intensity >= 2);
  const spawns = spawnsOf(map);
  const offBeat = spawns.flatMap(({ at, s }) =>
    (["gap", "delay"] as const).flatMap((field) => {
      const value = s[field];
      if (value === undefined) return [];
      const off = Math.abs(value - Math.round(value / half) * half);
      return off > TOLERANCE ? [{ at, foe: s.foe, field, value }] : [];
    }),
  );
  const report = {
    id: map.id,
    bar,
    curve,
    runs,
    peaks,
    plateau: Math.max(0, ...hot.map(span)),
    breather: { seconds: breatherSeconds, secret },
    opening: (first?.seconds ?? end) / bar,
    offBeat,
    rests: map.boss.phases.map((p) => p.rest),
    behind: {
      left: spawns.filter(({ s }) => s.from === "left").length,
      total: spawns.length,
      first: spawns.at(0)?.s.from === "left",
    },
    par: run.boss + PAR.boss,
  };
  const holds = (id: CheckId) => CHECKS.find((c) => c.id === id)?.holds(report) ?? false;
  const passes: Record<CheckId, boolean> = {
    peaks: holds("peaks"),
    plateau: holds("plateau"),
    breather: holds("breather"),
    beat: holds("beat"),
    rests: holds("rests"),
    behind: holds("behind"),
  };
  return { ...report, passes };
};
