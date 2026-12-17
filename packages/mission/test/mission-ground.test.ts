import assert from "node:assert/strict";
import test from "node:test";

import { followGround, keptInLock, landingOf } from "../src/moves/domain/ground.ts";

test("a turned phone moves what stands on the ground with the ground", () => {
  assert.equal(followGround({ height: 230, from: 246, to: 156 }), 140);
  assert.equal(followGround({ height: 140, from: 156, to: 246 }), 230);
});

test("a foe of a locked wave is brought back within the hero's reach", () => {
  assert.equal(keptInLock({ x: 300, width: 14, left: 100, right: 280 }), 266);
  assert.equal(keptInLock({ x: 40, width: 14, left: 100, right: 280 }), 100);
  assert.equal(keptInLock({ x: 150, width: 14, left: 100, right: 280 }), 150);
});

// A locked camera on a phone held upright, seen from 1000: 188 stage pixels, as on an iPhone SE.
const LOCK = { left: 1024, right: 1132 };
const gapAfterSafe = (x: number, threats: readonly { x: number; reach: number }[]) =>
  Math.min(...threats.map((t) => Math.abs(t.x - x) - t.reach));

test("with nothing around, the hero comes back where they always did, at the left of the stage", () => {
  assert.equal(landingOf({ ...LOCK, threats: [] }), LOCK.left);
  assert.equal(landingOf({ ...LOCK, threats: [{ x: 1300, reach: 80 }] }), LOCK.left);
});

test("a hero never comes back where a wave lands before the safe time ends", () => {
  const ambush = [{ x: 984, reach: 80 }]; // behind the lock, on the old spot in two of the four safe seconds
  assert.ok(gapAfterSafe(LOCK.left, ambush) < 0, "the old spot is overrun");
  const x = landingOf({ ...LOCK, threats: ambush });
  assert.ok(gapAfterSafe(x, ambush) >= 24, `at ${x} there is room to move`);
  assert.ok(x >= LOCK.left && x <= LOCK.right, "and it is on the stage");
});

test("caught between two waves the hero comes back as far from both as the stage allows", () => {
  const pincer = [
    { x: 1010, reach: 56 },
    { x: 1150, reach: 56 },
  ];
  const x = landingOf({ ...LOCK, threats: pincer });
  assert.ok(Math.abs(x - 1080) <= 8, `${x} is the middle`);
});

test("a stage with no room left of a boss still brings the hero back, at its left", () => {
  assert.equal(landingOf({ left: 1024, right: 1000, threats: [{ x: 1030, reach: 56 }] }), 1024);
});
