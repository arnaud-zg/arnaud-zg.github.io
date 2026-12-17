// The controls. The right hand keeps the arrows; the thumb jumps on Space; the left hand rests on
// S D F, the three actions side by side, which sit in the same place on QWERTY and AZERTY, as
// does P, to pause. Enter or Space moves the screens on. Every one of them can be moved: the
// player gives an action another key from the pause menu, and no two actions share one.
export type Key =
  "left" | "right" | "up" | "down" | "jump" | "fire" | "bomb" | "guard" | "pause" | "start";
export const ACTIONS: readonly Key[] = [
  "left",
  "right",
  "up",
  "down",
  "jump",
  "fire",
  "bomb",
  "guard",
  "pause",
  "start",
];

// Which key each action answers to, by the key's name as the browser gives it, in lower case.
export type KeyMap = Readonly<Record<Key, string>>;
export const DEFAULT_KEYS: KeyMap = {
  left: "arrowleft",
  right: "arrowright",
  up: "arrowup",
  down: "arrowdown",
  jump: " ",
  fire: "s",
  bomb: "d",
  guard: "f",
  pause: "p",
  start: "enter",
};
export const keyOf = (key: string, map: KeyMap = DEFAULT_KEYS): Key | undefined => {
  const name = key.toLowerCase();
  return ACTIONS.find((action) => map[action] === name);
};

// The keys the page keeps for itself: Tab moves focus, Escape leaves, the modifiers chord.
const KEPT = ["tab", "escape", "meta", "control", "alt"];
// An action given a new key. Refused, and the map left as it was, when another action already
// answers to it (`taken` says which) or when it is one the page keeps (`kept`).
export type Remap = { readonly map: KeyMap; readonly taken?: Key; readonly kept?: boolean };
export const remap = (map: KeyMap, action: Key, key: string): Remap => {
  const name = key.toLowerCase();
  if (KEPT.includes(name)) return { map, kept: true };
  const taken = ACTIONS.find((other) => other !== action && map[other] === name);
  if (taken) return { map, taken };
  return { map: { ...map, [action]: name } };
};

// How a key reads on a keycap: arrows as arrows, the space bar by name, letters as capitals.
const NAMES: Partial<Record<string, string>> = {
  arrowleft: "←",
  arrowright: "→",
  arrowup: "↑",
  arrowdown: "↓",
  " ": "SPACE",
  enter: "ENTER",
  shift: "SHIFT",
  backspace: "BACK",
  capslock: "CAPS",
};
export const nameOf = (key: string) => NAMES[key] ?? key.toUpperCase();

// What the strip under the stage shows, in the order of the hands, with the keys as the player
// has them: the label names a word in the mission's labels.
export const stripOf = (map: KeyMap) =>
  [
    [`${nameOf(map.left)} ${nameOf(map.right)}`, "keyMove"],
    [nameOf(map.up), "keyAim"],
    [nameOf(map.down), "keyCrouch"],
    [nameOf(map.jump), "keyJump"],
    [nameOf(map.fire), "keyFire"],
    [nameOf(map.bomb), "keyBomb"],
    [nameOf(map.guard), "keyGuard"],
    [nameOf(map.pause), "keyPause"],
  ] as const;

// One thumb plays: the hero fires on their own, and one control does the rest. The stick (the
// arrows, on a keyboard) moves and aims as ever. The one button is the stick itself on the deck
// and the jump key on a keyboard: a tap jumps, a hold guards, and the hold let go, or the stick
// steered, stops guarding. The deck and the keyboard both feed this, so they play the same.
export const THUMB = { tap: 0.22 } as const; // seconds: a press shorter than this is a tap
export type Thumb =
  { readonly downAt: number; readonly holding: boolean; readonly moved: boolean } | undefined;
export type ThumbEvent = "down" | "steer" | "tick" | "up";
export type ThumbResult = { readonly thumb: Thumb; readonly press?: Key; readonly release?: Key };
export const thumbOf = (thumb: Thumb, event: ThumbEvent, now: number): ThumbResult => {
  if (event === "down") return { thumb: { downAt: now, holding: false, moved: false } };
  if (!thumb) return { thumb };
  if (event === "steer")
    return {
      thumb: { ...thumb, moved: true, holding: false },
      ...(thumb.holding ? { release: "guard" } : {}),
    };
  if (event === "tick")
    return !thumb.holding && !thumb.moved && now - thumb.downAt >= THUMB.tap
      ? { thumb: { ...thumb, holding: true }, press: "guard" }
      : { thumb };
  if (thumb.holding) return { thumb: undefined, release: "guard" };
  return { thumb: undefined, ...(thumb.moved ? {} : { press: "jump" }) };
};

// On a touch screen the controls get a deck of their own, never laid over the stage: under it
// when the phone stands upright, in two columns either side when it lies on its side (the
// stick on the left, the buttons on the right). Sizes in CSS pixels. Without touch, no deck.
export type Deck = {
  readonly mode: "none" | "bottom" | "side";
  readonly size: number; // the deck's height (bottom) or each column's width (side)
  readonly stage: {
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
  };
};
export const DECK = { bottom: [170, 240], side: [150, 210], share: 0.32 } as const;
const clamp = (n: number, [lo, hi]: readonly [number, number]) =>
  Math.round(Math.max(lo, Math.min(hi, n)));

export const deckOf = (width: number, height: number, touch: boolean): Deck => {
  if (!touch) return { mode: "none", size: 0, stage: { x: 0, y: 0, w: width, h: height } };
  if (height >= width) {
    const size = clamp(height * DECK.share, DECK.bottom);
    return { mode: "bottom", size, stage: { x: 0, y: 0, w: width, h: height - size } };
  }
  const size = clamp(width * 0.2, DECK.side);
  return { mode: "side", size, stage: { x: size, y: 0, w: width - size * 2, h: height } };
};

// How many screen pixels a stage pixel takes, for a stage area: as big as fits, 2 to 5.
export const scaleOf = (w: number, h: number) =>
  Math.max(2, Math.min(5, Math.floor(Math.min(w / 300, h / 190))));

// The smallest stage it plays on (an iPhone SE either way, bars included); below, it says sorry.
export const FLOOR = { width: 170, height: 140 } as const;
export const playable = ({ width, height }: { width: number; height: number }) =>
  width >= FLOOR.width && height >= FLOOR.height;
