// Teach by doing (screen.md): the ki stretch of a map shows each key once, in the world, at the
// moment it is needed, in place of a card of controls. A hint is the key's cap and its word over
// the thing that asks for it. It goes after the key's first use or HINT.hold seconds, and a key
// the player has already used is never taught: the player who knows runs through.
import type { MapEvent, MissionMap } from "../../campaign/domain/map.ts";
import type { Key } from "../../input/domain/controls.ts";

export const HINT = { hold: 3 } as const; // seconds a hint stays up, unless its key is used first

// Each lesson names a word of the labels and the keys it teaches.
export type Lesson = "keyMove" | "keyFire" | "keyAim" | "keyCrouch" | "keyJump" | "keyGuard";
export const LESSONS: Readonly<Record<Lesson, readonly Key[]>> = {
  keyMove: ["left", "right"],
  keyFire: ["fire"],
  keyAim: ["up"],
  keyCrouch: ["down"],
  keyJump: ["jump"],
  keyGuard: ["guard"],
};

// What asks for a key: the first step of the map, a crate (fire), a drone overhead (aim up), a
// bug on the ground (crouch, then jump), the first shot at the hero (guard). Boards and props
// carry their own words already; bombs and the secret moves are found, not taught.
export type Cue = "start" | "crate" | "drone" | "bug" | "shot";
export const TEACHES: Readonly<Record<Cue, readonly Lesson[]>> = {
  start: ["keyMove"],
  crate: ["keyFire"],
  drone: ["keyAim"],
  bug: ["keyCrouch", "keyJump"],
  shot: ["keyGuard"],
};

export type Up = { readonly lesson: Lesson; readonly at: number; readonly x: number };
export type Hints = { readonly done: readonly Lesson[]; readonly up?: Up };
export const HINTS: Hints = { done: [] };

const learnt = (lesson: Lesson, used: ReadonlySet<Key>) =>
  LESSONS[lesson].some((key) => used.has(key));

// A cue at `x` in the map: the first of its lessons not yet learnt goes up, one at a time. A
// lesson whose key the player has used counts as learnt, so the next one of the cue can follow.
export const cue = (
  hints: Hints,
  what: Cue,
  { x, now, used }: { x: number; now: number; used: ReadonlySet<Key> },
): Hints => {
  if (hints.up) return hints;
  const done = [
    ...hints.done,
    ...TEACHES[what].filter((l) => !hints.done.includes(l) && learnt(l, used)),
  ];
  const lesson = TEACHES[what].find((l) => !done.includes(l));
  if (!lesson) return done.length === hints.done.length ? hints : { done };
  return { done: [...done, lesson], up: { lesson, at: now, x } };
};

// Each frame: the hint up comes down once its key is used, or its time is over.
export const settle = (hints: Hints, { now, used }: { now: number; used: ReadonlySet<Key> }) => {
  const { up } = hints;
  if (!up) return hints;
  return now - up.at >= HINT.hold || learnt(up.lesson, used) ? { done: hints.done } : hints;
};

// The lessons a map asks for, in the order its events come, each once, with where: the first
// event that calls for a key is where the key is taught. The test reads a map's ki stretch.
const CUES: Partial<Record<string, Cue>> = { drone: "drone", bug: "bug", robot: "shot" };
const asksOf = (e: MapEvent): { cue: Cue; at: number }[] => {
  if (e.kind === "crate") return [{ cue: "crate", at: e.x }];
  if (e.kind === "spawn") {
    const c = CUES[e.spawn.foe];
    return c ? [{ cue: c, at: e.at }] : [];
  }
  if (e.kind === "lock")
    return e.wave.flatMap((s) => {
      const c = CUES[s.foe];
      return c ? [{ cue: c, at: e.at }] : [];
    });
  return [];
};
export const lessonsOf = (map: MissionMap): readonly { lesson: Lesson; at: number }[] => {
  const asks: { cue: Cue; at: number }[] = [{ cue: "start", at: 0 }, ...map.events.flatMap(asksOf)];
  const seen = new Set<Lesson>();
  return asks.flatMap(({ cue: c, at }) =>
    TEACHES[c].flatMap((lesson) => {
      if (seen.has(lesson)) return [];
      seen.add(lesson);
      return [{ lesson, at }];
    }),
  );
};
