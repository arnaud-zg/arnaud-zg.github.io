// What a typed sequence means: the code that starts the mission, typed or swiped, and the one
// cheat the title listens for (campaign/domain/levels/catalog/eggs.ts says what each gives). Pure,
// so the page ships only this (and the listener in arcade/adapters/dom.trigger.ts) until the code
// is in.
import type { Key } from "./controls.ts";

const LETTERS = [
  "a",
  "b",
  "c",
  "d",
  "e",
  "f",
  "g",
  "h",
  "i",
  "j",
  "k",
  "l",
  "m",
  "n",
  "o",
  "p",
  "q",
  "r",
  "s",
  "t",
  "u",
  "v",
  "w",
  "x",
  "y",
  "z",
] as const;
type Letter = (typeof LETTERS)[number];
export type CodeKey = "up" | "down" | "left" | "right" | "tap" | Letter;
export type CodeId = "konami" | "cheat";
const IDS: readonly CodeId[] = ["konami", "cheat"];

// ↑ ↑ ↓ ↓ ← → ← → B A, the classic: on a touch screen the arrows are swipes and the letters taps.
// I D D Q D, the old cheat, typed on the title.
export const CODES: Readonly<Record<CodeId, readonly CodeKey[]>> = {
  konami: ["up", "up", "down", "down", "left", "right", "left", "right", "b", "a"],
  cheat: ["i", "d", "d", "q", "d"],
};
const LONGEST = Math.max(...Object.values(CODES).map((code) => code.length));

// Whether the keys end on the code; a tap stands for either of a code's last two letters.
const endsOn = (keys: readonly CodeKey[], code: readonly CodeKey[]) =>
  keys.length >= code.length &&
  code.every((k, i) => {
    const typed = keys[keys.length - code.length + i];
    return typed === k || (typed === "tap" && i >= code.length - 2);
  });

// The keys typed so far, and the code the last one completed, if any.
export const readCode = (history: readonly CodeKey[], key: CodeKey) => {
  const next = [...history, key].slice(-LONGEST);
  const done = IDS.find((id) => endsOn(next, CODES[id]));
  return { history: done ? [] : next, done };
};

// The page's reader: the one code that starts the mission.
export const pushCode = (history: readonly CodeKey[], key: CodeKey) => {
  const read = readCode(history, key);
  return { history: read.history, done: read.done === "konami" };
};

const ARROWS: Readonly<Partial<Record<string, CodeKey>>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};
export const keyOf = (key: string): CodeKey | undefined =>
  ARROWS[key] ?? LETTERS.find((letter) => letter === key.toLowerCase());

// Inside the game a code is typed on the title or in pause. A letter an action owns speaks to a
// code only where that action does nothing, so a code never fights a key the player moved; an
// arrow always speaks (a cursor moved up and back down is no harm); nothing speaks while a row of
// the keys page waits for its new key.
export type CodeScreen = "title" | "pause";
const ACTS: Readonly<Record<CodeScreen, readonly Key[]>> = {
  title: ["start", "jump", "fire"],
  pause: ["jump", "fire", "start", "pause"],
};
export const codeKeyOf = ({
  raw,
  owned,
  screen,
  waiting,
}: {
  raw: string; // the key as the browser names it
  owned: Key | undefined; // the action that has it (controls.ts, keyOf)
  screen: CodeScreen;
  waiting: boolean; // a row waits for its new key
}): CodeKey | undefined => {
  if (waiting) return undefined;
  const key = keyOf(raw);
  if (key === undefined || owned === undefined || ARROWS[raw] !== undefined) return key;
  return ACTS[screen].includes(owned) ? undefined : key;
};

// A finger that moves less than `min` pixels taps; otherwise it swipes the way it went most.
export const swipeOf = (dx: number, dy: number, min = 30): CodeKey => {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return "tap";
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
};
