import assert from "node:assert/strict";
import test from "node:test";

import { darker, INK } from "../src/arcade/adapters/canvas.sprites.ts";
import { fadeOf } from "../src/arcade/domain/effects.ts";

test("a fresh speck keeps its colour and size, an old one steps down and shrinks", () => {
  assert.deepEqual(fadeOf({ life: 1, max: 1, now: 0 }), { steps: 0, shrink: false, shown: true });
  assert.deepEqual(fadeOf({ life: 0.4, max: 1, now: 0 }), { steps: 1, shrink: true, shown: true });
  assert.equal(fadeOf({ life: 0.1, max: 1, now: 0 }).steps, 2);
});

test("a dying speck blinks on the game's beat instead of turning see-through", () => {
  const shown = [0, 1, 2, 3].map((i) => fadeOf({ life: 0.1, max: 1, now: i / 30 }).shown);
  assert.deepEqual(shown, [true, false, true, false]);
});

test("the palette steps down its own ramps, and a map's colour stays one flat colour", () => {
  assert.equal(darker(INK.goldLight, 2), INK.ember);
  assert.equal(darker(INK.stoneLight, 1), INK.stone);
  assert.match(darker("#4a8a3c", 1), /^#[0-9a-f]{6}$/);
  assert.notEqual(darker("#4a8a3c", 1), "#4a8a3c");
});
