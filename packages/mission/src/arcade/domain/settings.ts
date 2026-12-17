// What a player can change, all in one place: the pause menu's rows and what each one means. The
// cabinet reads these and decides nothing on its own; storage.settings.ts keeps them between
// visits. Every switch is here, so a new one is a row and nothing more.
import type { KeyMap } from "../../input/domain/controls.ts";
import { ACTIONS, DEFAULT_KEYS } from "../../input/domain/controls.ts";

export type Motion = "full" | "reduced";
export type Settings = {
  readonly sound: boolean;
  readonly haptics: boolean; // its own switch, apart from the sound
  readonly assist: boolean; // the ladder capped at Senior, with margins (difficulty.ts)
  readonly motion: Motion; // reduced: the game, with what moves the whole stage turned off
  readonly autoFire: boolean; // the hero fires on their own
  readonly oneThumb: boolean; // one stick or one key plays (controls.ts); fires on its own too
  readonly keys: KeyMap;
};
export const SETTINGS: Settings = {
  sound: true,
  haptics: true,
  assist: false,
  motion: "full",
  autoFire: false,
  oneThumb: false,
  keys: DEFAULT_KEYS,
};

// What was saved, whole or in part, made whole: a field never chosen takes its default, a key
// never moved its own, an action no longer known is dropped. `reduced` is the system's wish for
// less motion: the default for motion when the player never chose, and nothing more once they have.
export type Saved = Partial<Omit<Settings, "keys">> & {
  readonly keys?: Readonly<Record<string, string>>;
};
export const migrate = (saved: Saved | undefined, reduced: boolean): Settings => ({
  ...SETTINGS,
  motion: reduced ? "reduced" : "full",
  ...saved,
  keys: ACTIONS.reduce<KeyMap>(
    (keys, action) => ({ ...keys, [action]: saved?.keys?.[action] ?? DEFAULT_KEYS[action] }),
    DEFAULT_KEYS,
  ),
});

// The pause menu's rows, in order: seven at most, one line each.
export const ROWS = [
  "sound",
  "haptics",
  "assist",
  "motion",
  "autoFire",
  "oneThumb",
  "keys",
] as const;
export type Row = (typeof ROWS)[number];
// The keys row only where there are keys: a touch screen plays on the deck.
export const rowsOf = ({ touch }: { touch: boolean }): readonly Row[] =>
  touch ? ROWS.filter((row) => row !== "keys") : ROWS;

// A row picked: a switch flips, motion goes the other way, the keys row opens its page instead.
export const toggle = (settings: Settings, row: Row): Settings => {
  if (row === "keys") return settings;
  if (row === "motion")
    return { ...settings, motion: settings.motion === "full" ? "reduced" : "full" };
  return { ...settings, [row]: !settings[row] };
};

// Whether the hero fires without a press: a switch of its own, and part of the one-thumb mode.
export const firesAlone = ({ autoFire, oneThumb }: Settings) => autoFire || oneThumb;

// What reduced motion turns off, and nothing else (screen.md): what shakes the whole stage, what
// drifts across it, the copies a fast move leaves behind, the frames that flash white, and the run
// that plays behind a title left alone. The cabinet reads this once a frame and asks nothing else about motion.
export type Effects = {
  readonly shake: boolean;
  readonly weather: boolean;
  readonly afterimages: boolean;
  readonly flash: boolean;
  readonly attract: boolean;
};
export const effectsOf = (motion: Motion): Effects => {
  const on = motion === "full";
  return { shake: on, weather: on, afterimages: on, flash: on, attract: on };
};
