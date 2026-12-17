// The attract run, as on a cabinet left alone: after a while on the title, a short scripted run
// plays behind it, then the title returns. Every scene is worked out from the clock alone. No rule
// of the game runs, so there is no score, no save and no egg in it. The arcade draws it
// (canvas.attract.ts). Distances in stage pixels, heights up from the ground, times in seconds.
import type { FoeKind } from "../map.ts";

export const ATTRACT = { idle: 20, run: 15 } as const; // seconds alone before a run, seconds it lasts

// How far into a run a title left alone for `idle` seconds is; undefined while the title waits.
// With motion off it only ever waits.
export const attractAt = ({ idle, motion }: { idle: number; motion: boolean }) => {
  const into = (idle % (ATTRACT.idle + ATTRACT.run)) - ATTRACT.idle;
  return motion && into >= 0 ? into : undefined;
};

const PACE = 74; // the hero's run, and the camera's
const HOLD = 0.36; // the share of the stage behind the hero
const EDGE = 1.2; // seconds the hero takes to run in, and to run out
const LEAP = { rise: 178, fall: 280, time: 178 / 280 } as const;
const SHOT = { time: 0.25, every: 0.15, count: 3 } as const; // how long one flies; three to a foe
const BANG = 0.35;
const WALK: Readonly<Record<FoeKind, number>> = { bug: 28, robot: 20, drone: 40 };
const LIFT: Readonly<Record<FoeKind, number>> = { bug: 0, robot: 0, drone: 46 };
const AHEAD: Readonly<Record<FoeKind, number>> = { bug: 60, robot: 80, drone: 4 }; // where each falls, from the hero

// The script: when the hero leaps, and the second each foe falls.
const LEAPS = [3.1, 6.6, 11.3] as const;
const FALLS: readonly (readonly [number, FoeKind])[] = [
  [2.4, "bug"],
  [4.4, "drone"],
  [5.6, "bug"],
  [6.2, "bug"],
  [7.8, "robot"],
  [9.2, "drone"],
  [10.6, "robot"],
  [12.4, "bug"],
  [13.2, "robot"],
];

type Spot = { readonly x: number; readonly lift: number };
export type Scene = {
  readonly camX: number;
  readonly hero: Spot & { readonly aim: "ahead" | "up"; readonly firing: boolean };
  readonly foes: readonly (Spot & { readonly id: number; readonly kind: FoeKind })[];
  readonly shots: readonly Spot[];
  readonly bangs: readonly (Spot & { readonly age: number })[]; // age: 0 to 1
};

const liftAt = (t: number) => {
  const since = LEAPS.map((at) => t - at).find((s) => s >= 0 && s < LEAP.time);
  return since === undefined ? 0 : LEAP.rise * since - LEAP.fall * since ** 2;
};
const heroAt = (t: number, width: number) => {
  const hold = width * HOLD;
  const entering = Math.max(0, 1 - t / EDGE) * (hold + 16);
  const leaving = Math.max(0, 1 - (ATTRACT.run - t) / EDGE) * (width - hold);
  return t * PACE + hold - entering + leaving;
};
const foeAt = ([at, kind]: readonly [number, FoeKind], t: number, width: number): Spot => ({
  x: heroAt(at, width) + AHEAD[kind] + WALK[kind] * (at - t),
  lift: LIFT[kind],
});

export const sceneOf = ({ t, width }: { t: number; width: number }): Scene => {
  const camX = t * PACE;
  const fired = FALLS.flatMap((fall) =>
    Array.from({ length: SHOT.count }, (_, i) => ({
      fall,
      at: fall[0] - SHOT.time - i * SHOT.every,
    })),
  );
  const target = FALLS.find(([at]) => t < at && at - t < 0.8);
  return {
    camX,
    hero: {
      x: heroAt(t, width),
      lift: liftAt(t),
      aim: target?.[1] === "drone" ? "up" : "ahead",
      firing: fired.some(({ at }) => t >= at && t - at < 0.05),
    },
    foes: FALLS.flatMap((fall, id) => {
      const spot = foeAt(fall, t, width);
      const there = t < fall[0] && spot.x < camX + width;
      return there ? [{ id, kind: fall[1], ...spot }] : [];
    }),
    // Each shot leaves the hero's gun and meets its foe a moment later.
    shots: fired.flatMap(({ fall, at }) => {
      const p = (t - at) / SHOT.time;
      if (p < 0 || p >= 1) return [];
      const up = fall[1] === "drone";
      const from = { x: heroAt(at, width) + (up ? 8 : 20), lift: liftAt(at) + (up ? 24 : 11) };
      const to = foeAt(fall, at + SHOT.time, width);
      return [
        { x: from.x + (to.x + 5 - from.x) * p, lift: from.lift + (to.lift + 4 - from.lift) * p },
      ];
    }),
    bangs: FALLS.flatMap((fall) => {
      const age = (t - fall[0]) / BANG;
      const { x, lift } = foeAt(fall, fall[0], width);
      return age >= 0 && age < 1 ? [{ x: x + 6, lift: lift + 4, age }] : [];
    }),
  };
};
