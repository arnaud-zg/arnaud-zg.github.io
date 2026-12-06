import assert from "node:assert/strict";
import test from "node:test";

import { darker, INK } from "../src/arcade/adapters/canvas.sprites.ts";
import {
  fadeOf,
  flakesOf,
  ghostOf,
  landed,
  poseOf,
  sprayAngle,
} from "../src/arcade/domain/effects.ts";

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

test("sparks fly away from the blow and upward, whatever the random draw", () => {
  for (const r of [0, 0.5, 1]) {
    const right = sprayAngle({ away: 1, r });
    const left = sprayAngle({ away: -1, r });
    assert.ok(Math.cos(right) > 0 && Math.sin(right) < 0.3, `right ${r}`);
    assert.ok(Math.cos(left) < 0 && Math.sin(left) < 0.3, `left ${r}`);
  }
});

test("a spark bounces lower off the floor, then lies still", () => {
  const bounced = landed({ speck: { y: 101, vx: 40, vy: 120 }, floor: 100 });
  assert.deepEqual(bounced, { y: 100, vx: 20, vy: -42 });
  assert.deepEqual(landed({ speck: { y: 101, vx: 20, vy: 30 }, floor: 100 }), {
    y: 100,
    vx: 0,
    vy: 0,
  });
  const flying = { y: 50, vx: 10, vy: 60 };
  assert.equal(landed({ speck: flying, floor: 100 }), flying);
});

test("the hero stretches as it leaves the ground and squashes harder the harder it lands", () => {
  const far = { sinceJump: 9, sinceLand: 9, impact: 0 };
  assert.deepEqual(poseOf(far), { dw: 0, dh: 0 });
  assert.deepEqual(poseOf({ ...far, sinceJump: 0.02 }), { dw: -2, dh: 2 });
  const soft = poseOf({ ...far, sinceLand: 0, impact: 60 });
  const hard = poseOf({ ...far, sinceLand: 0, impact: 300 });
  assert.ok(hard.dh < soft.dh && soft.dh < 0);
  assert.deepEqual(hard, { dw: 3, dh: -3 });
  assert.deepEqual(poseOf({ ...far, sinceLand: 0.115, impact: 300 }), { dw: 0, dh: 0 });
});

test("an afterimage darkens as it ages, thins out last, then is gone", () => {
  assert.deepEqual(ghostOf(0), { shade: 0, thin: false });
  assert.deepEqual(ghostOf(0.05), { shade: 1, thin: false });
  assert.deepEqual(ghostOf(0.1), { shade: 2, thin: true });
  assert.equal(ghostOf(0.12), undefined);
});

test("weather stays on the stage, moves with the clock, and rain splashes only at the ground", () => {
  for (const kind of ["leaves", "rain", "sand"] as const) {
    const now = flakesOf({ kind, t: 3, cam: 120, w: 320, h: 150 });
    const later = flakesOf({ kind, t: 3.1, cam: 120, w: 320, h: 150 });
    assert.equal(now.length, 36);
    assert.ok(
      now.every((f) => f.x >= -24 && f.x <= 344 && f.y >= 0 && f.y < 150),
      kind,
    );
    assert.notDeepEqual(now, later, kind);
    assert.ok(now.filter((f) => f.splash).every((f) => kind === "rain" && f.near && f.y > 146));
  }
});
