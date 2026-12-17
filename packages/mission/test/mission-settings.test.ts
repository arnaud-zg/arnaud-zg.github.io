import assert from "node:assert/strict";
import test from "node:test";

import { settingsStoreOf } from "../src/arcade/adapters/storage.settings.ts";
import {
  effectsOf,
  firesAlone,
  migrate,
  ROWS,
  rowsOf,
  SETTINGS,
  toggle,
} from "../src/arcade/domain/settings.ts";
import { DEFAULT_KEYS } from "../src/input/domain/controls.ts";

// A storage in memory, and one that refuses everything, as a private window does.
const memory = (items: Record<string, string> = {}) => ({
  getItem: (key: string) => items[key] ?? null,
  setItem: (key: string, value: string) => {
    items[key] = value;
  },
});
const refusing = () => ({
  getItem: (): string | null => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("quota");
  },
});
const storeOf = (storage: Pick<Storage, "getItem" | "setItem">, reduced = false) =>
  settingsStoreOf({ storage: () => storage, reduced: () => reduced });
const saved = (value: unknown) => memory({ "mission-settings": JSON.stringify(value) });

test("a first visit plays with sound, vibration and full motion, Assist off, the keys as printed", () => {
  assert.deepEqual(storeOf(memory()).read(), SETTINGS);
  assert.deepEqual(SETTINGS.keys, DEFAULT_KEYS);
});

test("the pause menu has seven rows at most, and the keys row only where there are keys", () => {
  assert.equal(ROWS.length, 7, "seven rows, the most a pause screen holds");
  assert.deepEqual(rowsOf({ touch: false }), ROWS);
  assert.deepEqual(
    rowsOf({ touch: true }),
    ROWS.filter((row) => row !== "keys"),
  );
});

test("a row flips its own switch and nothing else; motion goes the other way; the keys row flips nothing", () => {
  for (const row of ROWS) {
    const next = toggle(SETTINGS, row);
    assert.deepEqual({ ...next, [row]: SETTINGS[row] }, SETTINGS, `${row} alone`);
    if (row !== "keys") assert.notDeepEqual(next[row], SETTINGS[row], `${row} flipped`);
  }
  assert.equal(toggle(SETTINGS, "motion").motion, "reduced");
  assert.equal(toggle(toggle(SETTINGS, "motion"), "motion").motion, "full");
});

test("haptics have their own switch: sound off leaves them on, and off they leave the sound", () => {
  const quiet = toggle(SETTINGS, "sound");
  assert.equal(quiet.sound, false);
  assert.equal(quiet.haptics, true);
  const still = toggle(SETTINGS, "haptics");
  assert.equal(still.haptics, false);
  assert.equal(still.sound, true);
});

test("a choice made is there on the next visit, the keys not moved as they were", () => {
  const storage = memory();
  storeOf(storage).write({ ...SETTINGS, assist: true, keys: { ...DEFAULT_KEYS, fire: "j" } });
  const again = storeOf(storage).read();
  assert.equal(again.assist, true);
  assert.equal(again.keys.fire, "j");
  assert.equal(again.keys.bomb, "d");
});

test("a corrupt save falls back to the defaults; a partial or newer save keeps what it knows", () => {
  assert.deepEqual(storeOf(memory({ "mission-settings": "{not json" })).read(), SETTINGS);
  assert.deepEqual(storeOf(saved({ sound: "loud" })).read(), SETTINGS);
  assert.deepEqual(storeOf(saved({ motion: "sideways" })).read(), SETTINGS);
  const partial = storeOf(saved({ assist: true, later: 3, keys: { fire: "j", zoom: "z" } })).read();
  assert.equal(partial.assist, true);
  assert.equal(partial.keys.fire, "j");
  assert.equal(partial.keys.jump, " ");
  assert.equal("zoom" in partial.keys, false, "an unknown action is dropped");
});

test("a browser that blocks storage plays with the defaults, and nothing throws", () => {
  const store = storeOf(refusing());
  assert.deepEqual(store.read(), SETTINGS);
  assert.doesNotThrow(() => store.write(SETTINGS));
});

test("motion starts as the system asks, until the player chooses", () => {
  assert.equal(storeOf(memory(), true).read().motion, "reduced");
  assert.equal(storeOf(memory(), false).read().motion, "full");
  assert.equal(
    storeOf(saved({ motion: "full" }), true).read().motion,
    "full",
    "a choice outlives it",
  );
  assert.equal(migrate({ motion: "reduced" }, false).motion, "reduced");
  assert.equal(migrate(undefined, true).sound, true, "the system's wish touches motion alone");
});

test("the mute button's old save is read once: sound off, everything else as new", () => {
  const s = storeOf(memory({ "mission-muted": "1" })).read();
  assert.equal(s.sound, false);
  assert.deepEqual({ ...s, sound: true }, SETTINGS);
});

test("reduced motion turns off the shake, the weather, the afterimages, the flash frame and the attract run, and nothing else", () => {
  assert.deepEqual(effectsOf("reduced"), {
    shake: false,
    weather: false,
    afterimages: false,
    flash: false,
    attract: false,
  });
  assert.deepEqual(effectsOf("full"), {
    shake: true,
    weather: true,
    afterimages: true,
    flash: true,
    attract: true,
  });
  const reduced = toggle(SETTINGS, "motion");
  assert.deepEqual(
    { ...reduced, motion: "full" },
    SETTINGS,
    "sound, haptics, Assist, fire, keys stay",
  );
});

test("the hero fires alone under the auto-fire switch, and in the one-thumb mode", () => {
  assert.equal(firesAlone(SETTINGS), false);
  assert.equal(firesAlone(toggle(SETTINGS, "autoFire")), true);
  assert.equal(firesAlone(toggle(SETTINGS, "oneThumb")), true);
});
