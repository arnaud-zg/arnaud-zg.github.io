import assert from "node:assert/strict";
import test from "node:test";

import { beatOf, FINALE, flameOf, outlineOf, spiralAt } from "../src/arcade/domain/finale.ts";

test("the boss's finale runs pull, feed, implode, burst, then is done", () => {
  const at = (t: number) => beatOf(t).beat;
  const feed = FINALE.pull + 0.01;
  const implode = FINALE.pull + FINALE.feed + 0.01;
  const burst = FINALE.pull + FINALE.feed + FINALE.implode + 0.01;
  assert.deepEqual(
    [at(0), at(feed), at(implode), at(burst), at(9)],
    ["pull", "feed", "implode", "burst", "done"],
  );
  assert.equal(beatOf(FINALE.pull / 2).k, 0.5);
});

test("debris winds in from its ring to the centre", () => {
  const start = spiralAt({ i: 3, n: 28, k: 0, r: 60 });
  const end = spiralAt({ i: 3, n: 28, k: 1, r: 60 });
  assert.ok(Math.hypot(start.x, start.y) > 30);
  assert.ok(Math.hypot(end.x, end.y) < 0.001);
});

test("a sprite's outline is every empty pixel touching it, inside and around", () => {
  const dot = outlineOf([[true]]);
  assert.deepEqual(dot.map((p) => `${p.x},${p.y}`).sort(), ["-1,0", "0,-1", "0,1", "1,0"]);
  const ring = outlineOf([
    [true, true, true],
    [true, false, true],
    [true, true, true],
  ]);
  assert.ok(
    ring.some((p) => p.x === 1 && p.y === 1),
    "the hole inside is outlined too",
  );
});

test("the aura flickers: over a second each pixel is both lit and dark", () => {
  const states = Array.from({ length: 60 }, (_, f) => flameOf({ i: 4, t: f / 60 }).lit);
  assert.ok(states.includes(true) && states.includes(false));
});
