import assert from "node:assert/strict";
import test from "node:test";

import type { Key } from "../src/input/domain/controls.ts";
import { cue, HINT, HINTS, LESSONS, lessonsOf, settle } from "../src/arcade/domain/hints.ts";
import { greenfield } from "../src/campaign/domain/levels/greenfield.ts";
import { MAPS } from "../src/campaign/domain/levels/index.ts";

test("the ki stretch of Greenfield, up to its first lock, shows each key once", () => {
  const lessons = lessonsOf(greenfield);
  const lock = greenfield.events.find((e) => e.kind === "lock");
  assert.ok(lock, "Greenfield has a lock");
  assert.deepEqual(
    lessons.map((l) => l.lesson).sort(),
    Object.keys(LESSONS).sort(),
    "every key, each once",
  );
  for (const l of lessons) assert.ok(l.at <= lock.x, `${l.lesson} is taught at ${l.at}`);
  const early = lessons.filter((l) => l.at <= 400).map((l) => l.lesson);
  assert.deepEqual(
    early,
    ["keyMove", "keyFire"],
    "the first 400 units: move, then fire at a crate",
  );
});

test("every map opens on move and fire, and never teaches a key twice", () => {
  for (const map of MAPS) {
    const names = lessonsOf(map).map((l) => l.lesson);
    assert.deepEqual(names.slice(0, 2), ["keyMove", "keyFire"], map.id);
    assert.equal(new Set(names).size, names.length, map.id);
  }
});

test("a hint goes up at its cue, comes down with the key's first use, and never comes back", () => {
  const used = new Set<Key>();
  let h = cue(HINTS, "crate", { x: 140, now: 10, used });
  assert.ok(h.up, "a hint is up");
  assert.equal(h.up.lesson, "keyFire");
  assert.equal(h.up.x, 140, "over the crate");
  h = settle(h, { now: 11, used });
  assert.ok(h.up, "still up before its time");
  used.add("fire");
  h = settle(h, { now: 11.1, used });
  assert.equal(h.up, undefined, "down with the first use");
  h = cue(h, "crate", { x: 250, now: 12, used });
  assert.equal(h.up, undefined, "the second crate teaches nothing");
});

test("a hint nobody acts on goes after three seconds, and the cue's next lesson follows", () => {
  const used = new Set<Key>();
  let h = cue(HINTS, "bug", { x: 640, now: 0, used });
  assert.equal(h.up?.lesson, "keyCrouch");
  h = settle(h, { now: HINT.hold - 0.1, used });
  assert.ok(h.up);
  h = settle(h, { now: HINT.hold, used });
  assert.equal(h.up, undefined);
  h = cue(h, "bug", { x: 640, now: HINT.hold, used });
  assert.equal(h.up?.lesson, "keyJump", "crouch, then jump");
});

test("a player who already knows a key is never shown it, and one hint at a time", () => {
  const used = new Set<Key>(["left", "right", "up"]);
  let h = cue(HINTS, "start", { x: 20, now: 0, used });
  assert.equal(h.up, undefined, "they moved already");
  h = cue(h, "drone", { x: 20, now: 1, used });
  assert.equal(h.up, undefined, "they aimed already");
  h = cue(h, "crate", { x: 140, now: 2, used });
  assert.equal(h.up?.lesson, "keyFire");
  h = cue(h, "shot", { x: 200, now: 2.5, used });
  assert.equal(h.up?.lesson, "keyFire", "the guard waits its turn");
  h = settle(h, { now: 6, used });
  h = cue(h, "shot", { x: 200, now: 6, used });
  assert.equal(h.up?.lesson, "keyGuard");
});
