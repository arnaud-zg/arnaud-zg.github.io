import assert from "node:assert/strict";
import test from "node:test";

import { Combos, inputOf, MOVES } from "../src/moves/domain/combos.ts";
import {
  HITSTOP,
  JUMP,
  Jumper,
  MAGNET,
  pullToward,
  sideOf,
  stopFor,
} from "../src/moves/domain/motion.ts";

const standing = () => {
  const j = new Jumper();
  j.ground(true, 0);
  return j;
};

test("a jump pressed on the ground jumps, once", () => {
  const j = standing();
  j.press(1);
  assert.equal(j.take(1, true), true);
  j.ground(false, 1.01);
  assert.equal(j.take(1.02, false), false, "no second jump in the air");
});

test("a jump pressed just after walking off a ledge still jumps", () => {
  const j = standing();
  j.ground(false, 2);
  j.press(2 + JUMP.coyote - 0.01);
  assert.equal(j.take(2 + JUMP.coyote - 0.01, false), true);
  const late = standing();
  late.ground(false, 2);
  late.press(2 + JUMP.coyote + 0.05);
  assert.equal(late.take(2 + JUMP.coyote + 0.05, false), false, "too late: falling");
});

test("a jump pressed just before landing jumps on landing; pressed too early, it does not", () => {
  const j = new Jumper();
  j.ground(false, 0);
  j.press(3);
  assert.equal(j.take(3, false), false, "still in the air");
  j.ground(true, 3 + JUMP.buffer - 0.02);
  assert.equal(j.take(3 + JUMP.buffer - 0.02, true), true);
  const early = new Jumper();
  early.press(3);
  early.ground(true, 3 + JUMP.buffer + 0.1);
  assert.equal(early.take(3 + JUMP.buffer + 0.1, true), false);
});

test("letting go of jump on the way up makes a short hop; at the top, nothing changes", () => {
  const j = standing();
  j.press(0);
  j.take(0, true);
  assert.equal(j.release(-JUMP.speed), -JUMP.speed * JUMP.cut);
  assert.equal(j.release(-JUMP.speed), -JUMP.speed, "only the first release cuts");
  const top = standing();
  top.press(0);
  top.take(0, true);
  assert.equal(top.release(-10), -10, "already slow: kept");
  assert.equal(top.release(40), 40);
  const dropped = standing();
  dropped.fall();
  assert.equal(dropped.release(-JUMP.speed), -JUMP.speed, "a drop through a ledge is not cut");
});

test("a pickup drifts to a hero close by, never past them, and stays put further off", () => {
  assert.ok(pullToward(100, 110, 0.05) > 100);
  assert.equal(pullToward(100, 101, 1), 101, "it stops at the hero");
  assert.equal(pullToward(100, 100 + MAGNET.reach + 1, 0.05), 100);
  assert.ok(pullToward(100, 90, 0.05) < 100, "from either side");
});

test("heavy blows freeze the world a moment, never long", () => {
  assert.equal(stopFor(0, HITSTOP.kill), HITSTOP.kill);
  assert.equal(stopFor(HITSTOP.heavy, HITSTOP.kill), HITSTOP.heavy, "blows do not stack");
  assert.equal(stopFor(0, 5), HITSTOP.max);
});

test("guard, back and jump roll out of harm's way, cheaper than any attack", () => {
  const c = new Combos();
  c.press("guard", 0);
  c.press("back", 0.1);
  assert.equal(c.press("jump", 0.2)?.id, "rollback");
  const roll = MOVES.find((m) => m.id === "rollback");
  assert.ok(roll && MOVES.every((m) => m === roll || m.cost > roll.cost));
  assert.equal(new Set(MOVES.map((m) => m.keys.join())).size, MOVES.length, "no two alike");
});

test("a step left faces left, anything else faces right", () => {
  assert.equal(sideOf(-3), -1);
  assert.equal(sideOf(2), 1);
  assert.equal(sideOf(0), 1);
});

test("one press is one jump: none without a press, none in the air, none on landing", () => {
  assert.equal(standing().take(0, true), false, "a run starts on its feet, not with a jump");
  const j = new Jumper();
  j.ground(false, 0);
  j.press(0.01);
  assert.equal(j.take(0.01, false), false, "dropped in, the hero has no ground to jump from");
  j.ground(true, 1);
  assert.equal(j.take(1, true), false, "nor does that press wait for the landing");
  j.press(2);
  assert.equal(j.take(2, true), true);
  j.ground(false, 2.02);
  j.ground(true, 3);
  assert.equal(j.take(3, true), false, "landing does not jump again on its own");
  j.press(4);
  assert.equal(j.take(4, true), true);
  j.ground(false, 4.02);
  j.press(4.04);
  assert.equal(j.take(4.04, false), false, "a second press in the air is no double jump");
});

test("a long fall off a ledge gives no late jump, however many frames it lasts", () => {
  const j = standing();
  for (let now = 1; now < 2; now += 1 / 60) j.ground(false, now);
  j.press(2);
  assert.equal(j.take(2, false), false);
});

test("the dash goes the way the hero faces, whichever arrow that is", () => {
  for (const [key, facing] of [
    ["right", 1],
    ["left", -1],
  ] as const) {
    const c = new Combos();
    const ahead = inputOf(key, facing);
    const behind = inputOf(key, facing === 1 ? -1 : 1);
    assert.deepEqual([ahead, behind], ["forward", "back"], key);
    c.press("guard", 0);
    if (ahead) c.press(ahead, 0.1);
    assert.equal(c.press("fire", 0.2)?.id, "dash", key);
  }
});
