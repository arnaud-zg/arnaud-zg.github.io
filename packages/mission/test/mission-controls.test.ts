import assert from "node:assert/strict";
import test from "node:test";

import {
  ACTIONS,
  DEFAULT_KEYS,
  keyOf,
  nameOf,
  remap,
  stripOf,
  THUMB,
  thumbOf,
} from "../src/input/domain/controls.ts";

test("every action answers to a key the player can move, and the moved key answers at once", () => {
  const fresh = ["q", "w", "e", "r", "t", "y", "u", "i", "o", "l"]; // none of them a default
  let map = DEFAULT_KEYS;
  ACTIONS.forEach((action, i) => {
    const result = remap(map, action, fresh[i] ?? "");
    assert.equal(result.taken, undefined, action);
    map = result.map;
  });
  ACTIONS.forEach((action, i) => assert.equal(keyOf(fresh[i] ?? "", map), action));
  assert.equal(keyOf("s", map), undefined, "the old key is free");
  assert.equal(keyOf("Q", map), "left", "case does not count");
});

test("a key another action already has is refused, and the map stays as it was", () => {
  const result = remap(DEFAULT_KEYS, "jump", "s");
  assert.equal(result.taken, "fire");
  assert.deepEqual(result.map, DEFAULT_KEYS);
  assert.equal(remap(DEFAULT_KEYS, "fire", "S").map.fire, "s", "an action may keep its own key");
});

test("the keys the page keeps, Tab, Escape and the modifiers, cannot be taken", () => {
  for (const key of ["Tab", "Escape", "Meta", "Control", "Alt"]) {
    const result = remap(DEFAULT_KEYS, "bomb", key);
    assert.equal(result.kept, true, key);
    assert.deepEqual(result.map, DEFAULT_KEYS);
  }
});

test("the keys read as caps: arrows as arrows, the space bar by name, letters as capitals", () => {
  assert.deepEqual(
    stripOf(DEFAULT_KEYS).map(([cap]) => cap),
    ["← →", "↑", "↓", "SPACE", "S", "D", "F", "P"],
  );
  assert.equal(nameOf("enter"), "ENTER");
  assert.equal(stripOf({ ...DEFAULT_KEYS, fire: "j" })[4][0], "J", "the strip follows a move");
});

test("one thumb: the stick moves, a tap jumps, a hold guards and lets go, a steer is neither", () => {
  let r = thumbOf(undefined, "down", 0);
  r = thumbOf(r.thumb, "tick", 0.1);
  assert.equal(r.press, undefined, "nothing until the thumb lifts or stays");
  r = thumbOf(r.thumb, "up", 0.15);
  assert.equal(r.press, "jump");
  assert.equal(r.thumb, undefined);

  r = thumbOf(undefined, "down", 1);
  r = thumbOf(r.thumb, "tick", 1 + THUMB.tap / 2);
  assert.equal(r.press, undefined, "not yet");
  r = thumbOf(r.thumb, "tick", 1.5);
  assert.equal(r.press, "guard", "a hold is the special");
  r = thumbOf(r.thumb, "tick", 2);
  assert.equal(r.press, undefined, "once");
  r = thumbOf(r.thumb, "up", 3);
  assert.equal(r.release, "guard");
  assert.equal(r.press, undefined, "a hold let go is no jump");

  r = thumbOf(undefined, "down", 5);
  r = thumbOf(r.thumb, "steer", 5.05);
  r = thumbOf(r.thumb, "tick", 6);
  assert.equal(r.press, undefined, "a steered stick never guards");
  r = thumbOf(r.thumb, "up", 6.1);
  assert.equal(r.press, undefined, "nor jumps");

  r = thumbOf(undefined, "down", 7);
  r = thumbOf(r.thumb, "tick", 7.5);
  r = thumbOf(r.thumb, "steer", 7.6);
  assert.equal(r.release, "guard", "steering out of a hold lets the guard go");
});

test("out of the box, Enter starts and the arrows move", () => {
  const pressed = ["Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
  assert.deepEqual(
    pressed.map((key) => keyOf(key)),
    ["start", "left", "right", "up", "down"],
  );
});
