import assert from "node:assert/strict";
import test from "node:test";

import {
  blowAt,
  BLOWS,
  hitsAfter,
  nextBlow,
  parries,
  popOf,
  rushes,
  STRING,
  waiting,
} from "../src/moves/domain/strings.ts";

test("fire close up strings jab, jab, launcher, then starts over", () => {
  let last = -1;
  const lifts = [0, 1, 2, 3].map(() => {
    last = nextBlow({ last, since: 0.2 });
    return blowAt(last).lift > 0;
  });
  assert.deepEqual(lifts, [false, false, true, false]);
});

test("a pause longer than the window starts the string again", () => {
  assert.equal(nextBlow({ last: 1, since: STRING.window + 0.01 }), 0);
  assert.equal(nextBlow({ last: 1, since: STRING.window }), 2);
});

test("the launcher hits harder and pushes further than a jab", () => {
  const [jab, , launcher] = BLOWS;
  assert.ok(launcher.damage > jab.damage && launcher.push > jab.push);
});

test("blows close together count up, a gap resets the counter", () => {
  assert.equal(hitsAfter({ hits: 4, since: 0.3 }), 5);
  assert.equal(hitsAfter({ hits: 4, since: 2 }), 1);
});

test("only a fresh press while running on the ground becomes a run attack", () => {
  assert.equal(rushes({ running: true, ground: true, held: false }), true);
  assert.equal(rushes({ running: true, ground: true, held: true }), false);
  assert.equal(rushes({ running: true, ground: false, held: false }), false);
  assert.equal(rushes({ running: false, ground: true, held: false }), false);
});

test("a juggled foe pops up less each time, a blow more than a bullet, and the juggle ends", () => {
  const pops = [0, 1, 2, 3, 4, 5].map((juggles) => popOf({ juggles, melee: true }));
  assert.ok(pops.slice(0, 5).every((p, i) => i === 0 || p < (pops[i - 1] ?? 0)));
  assert.equal(pops[5], 0);
  assert.ok(popOf({ juggles: 0, melee: true }) > popOf({ juggles: 0, melee: false }));
});

test("a guard pressed just before the shot parries; too early or after it only blocks", () => {
  assert.equal(parries({ pressed: 1, now: 1.1 }), true);
  assert.equal(parries({ pressed: 1, now: 1.3 }), false);
  assert.equal(parries({ pressed: 1.2, now: 1.1 }), false);
});

test("a press made just before the hero is ready waits; an old one is dropped", () => {
  assert.equal(waiting({ pressed: 1, now: 1.1 }), true);
  assert.equal(waiting({ pressed: 1, now: 1.2 }), false);
});
