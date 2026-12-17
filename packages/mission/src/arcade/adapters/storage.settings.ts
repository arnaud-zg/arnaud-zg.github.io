// The settings between visits, in localStorage, checked once here. Nothing in it can stop the
// game: a browser that blocks storage, a full quota or a save someone edited by hand all fall
// back to the defaults, and the choice is simply forgotten.
import * as z from "zod/mini"; // the small build: the schema loads with the game, not the page

import type { Settings } from "../domain/settings.ts";
import { migrate } from "../domain/settings.ts";

const KEY = "mission-settings";
const MUTED = "mission-muted"; // what the mute button saved before the settings existed

const saved = z.object({
  sound: z.optional(z.boolean()),
  haptics: z.optional(z.boolean()),
  assist: z.optional(z.boolean()),
  motion: z.optional(z.enum(["full", "reduced"])),
  autoFire: z.optional(z.boolean()),
  oneThumb: z.optional(z.boolean()),
  keys: z.optional(z.record(z.string(), z.string())), // migrate keeps the actions it knows
});

// What the store needs from the page: somewhere to keep a string, and the system's wish for
// less motion. The storage is asked for each time, since asking can itself throw.
export type Place = {
  readonly storage: () => Pick<Storage, "getItem" | "setItem">;
  readonly reduced: () => boolean;
};
export type SettingsStore = {
  readonly read: () => Settings;
  readonly write: (settings: Settings) => void;
};

const parseJson = (text: string | null): unknown => {
  try {
    return text === null ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
};

export const settingsStoreOf = ({ storage, reduced }: Place): SettingsStore => ({
  read: () => {
    let text: string | null = null;
    let muted = false;
    try {
      text = storage().getItem(KEY);
      muted = storage().getItem(MUTED) === "1";
    } catch {
      // no storage: the defaults, every visit
    }
    const parsed = saved.safeParse(parseJson(text));
    const legacy = text === null && muted ? { sound: false } : undefined;
    return migrate(parsed.success ? parsed.data : legacy, reduced());
  },
  write: (settings) => {
    try {
      storage().setItem(KEY, JSON.stringify(settings));
    } catch {
      // private mode or a full quota: the choice holds for this visit
    }
  },
});
