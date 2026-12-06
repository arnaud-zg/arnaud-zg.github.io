import type { Weather } from "../../campaign/domain/map.ts";

// How the effects move and age, apart from the screen. Pixel art never fades through
// transparency: a speck steps down its own palette, shrinks, then blinks out.
export const FADE = { first: 0.45, second: 0.75, blink: 30 } as const; // shares of a life; blinks a second

export type Fade = {
  readonly steps: 0 | 1 | 2; // how many shades darker than its own colour
  readonly shrink: boolean; // a big speck drops to one pixel
  readonly shown: boolean; // false on the off beat of the last blinks
};

// `life` and `max` in seconds, `now` the game clock, so every speck blinks on the same beat.
export const fadeOf = ({ life, max, now }: { life: number; max: number; now: number }): Fade => {
  const age = max > 0 ? 1 - Math.max(0, life) / max : 1;
  const steps = age >= FADE.second ? 2 : age >= FADE.first ? 1 : 0;
  const shown = age < FADE.second || Math.floor(now * FADE.blink) % 2 === 0;
  return { steps, shrink: age >= 0.5, shown };
};

// Sparks fly away from the blow, in a cone rising off the side that was struck, never in a
// random fountain. `r` is a random number from 0 to 1.
export const SPARK = { spread: 1.3, lift: 0.45, bounce: 0.35, rest: 18 } as const;
export const sprayAngle = ({ away, r }: { away: 1 | -1; r: number }) =>
  (away === 1 ? -SPARK.lift : Math.PI + SPARK.lift) + (r - 0.5) * SPARK.spread;

// A falling speck that meets the floor bounces once, lower each time, then lies still.
export type Speck = { readonly y: number; readonly vx: number; readonly vy: number };
export const landed = ({ speck, floor }: { speck: Speck; floor: number }): Speck => {
  if (speck.y <= floor || speck.vy <= 0) return speck;
  const vy = -speck.vy * SPARK.bounce;
  return Math.abs(vy) < SPARK.rest
    ? { y: floor, vx: 0, vy: 0 }
    : { y: floor, vx: speck.vx * 0.5, vy };
};

// The hero's body gives a little: tall and thin as it leaves the ground, short and wide as it
// lands, the harder the landing the flatter. Whole pixels, so the sprite stays crisp.
export const STRETCH = { takeoff: 0.12, land: 0.12, hard: 300, most: 3 } as const;
export type Pose = { readonly dw: number; readonly dh: number }; // pixels wider, pixels taller
export const poseOf = ({
  sinceJump,
  sinceLand,
  impact,
}: {
  sinceJump: number;
  sinceLand: number;
  impact: number; // the fall speed on landing, stage pixels a second
}): Pose => {
  if (sinceLand >= 0 && sinceLand < STRETCH.land) {
    const hard = 1 + (STRETCH.most - 1) * Math.min(1, impact / STRETCH.hard);
    const k = Math.round(hard * (1 - sinceLand / STRETCH.land));
    if (k > 0) return { dw: k, dh: -k };
  }
  if (sinceJump >= 0 && sinceJump < STRETCH.takeoff) return { dw: -2, dh: 2 };
  return { dw: 0, dh: 0 };
};

// A fast move leaves copies of the hero behind, a shade darker the older they are: whole
// silhouettes, never see-through. The oldest draws every other row, to thin it out.
export const GHOST = { every: 0.03, keep: 0.12, shades: 3 } as const;
export type Ghost = { readonly shade: number; readonly thin: boolean };
export const ghostOf = (age: number): Ghost | undefined => {
  if (age < 0 || age >= GHOST.keep) return undefined;
  const shade = Math.min(GHOST.shades - 1, Math.floor((age / GHOST.keep) * GHOST.shades));
  return { shade, thin: shade === GHOST.shades - 1 };
};

// Weather needs no state: each flake's place is worked out from its number and the clock, so it
// costs nothing to keep. Near flakes move faster and slide more with the camera than far ones.
export const WEATHER = { count: 36, near: 1.6 } as const;
const MOTION = {
  leaves: { vx: -8, vy: 16, streak: 0, sway: 3 },
  rain: { vx: -45, vy: 170, streak: 3, sway: 0 },
  sand: { vx: -150, vy: 6, streak: 3, sway: 1 },
} as const satisfies Record<Weather["kind"], Record<string, number>>;

export type Flake = {
  readonly x: number;
  readonly y: number;
  readonly near: boolean;
  readonly dx: number; // the streak's length and slant, pixels; 0 for a dot
  readonly dy: number;
  readonly splash: boolean; // a near raindrop that has reached the ground
};

const seedOf = (i: number, salt: number) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const wrap = (v: number, span: number) => ((v % span) + span) % span;

// `w` and `h` the stage's width and the ground's height, `cam` the camera's left edge.
export const flakesOf = ({
  kind,
  t,
  cam,
  w,
  h,
}: {
  kind: Weather["kind"];
  t: number;
  cam: number;
  w: number;
  h: number;
}): Flake[] => {
  const m = MOTION[kind];
  return Array.from({ length: WEATHER.count }, (_, i) => {
    const near = i % 3 === 0;
    const pace = (near ? WEATHER.near : 1) * (0.8 + seedOf(i, 3) * 0.4);
    const [vx, vy] = [m.vx * pace, m.vy * pace];
    const sway = m.sway * Math.sin(t * 2 + i);
    const x = wrap(seedOf(i, 1) * (w + 40) + vx * t - cam * (near ? 0.6 : 0.3), w + 40) - 20 + sway;
    const y = wrap(seedOf(i, 2) * h + vy * t, h);
    const len = m.streak ? m.streak + (near ? 1 : 0) : 0;
    const speed = Math.hypot(vx, vy) || 1;
    return {
      x,
      y,
      near,
      dx: Math.round((vx / speed) * len),
      dy: Math.round((vy / speed) * len),
      splash: kind === "rain" && near && y > h - 4,
    };
  });
};
