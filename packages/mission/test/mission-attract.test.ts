import assert from "node:assert/strict";
import test from "node:test";

import { effectsOf } from "../src/arcade/domain/settings.ts";
import { ATTRACT, attractAt, sceneOf } from "../src/campaign/domain/levels/attract.ts";
import { MAPS } from "../src/campaign/domain/levels/index.ts";

const WIDTHS = [188, 320, 420]; // a phone held upright, a small window, a wide one
const ticks = Array.from({ length: ATTRACT.run * 20 }, (_, i) => i / 20);

test("after twenty seconds alone the title plays a fifteen-second run, then waits again", () => {
  const at = (idle: number) => attractAt({ idle, motion: true });
  assert.equal(at(0), undefined);
  assert.equal(at(19.9), undefined);
  assert.equal(at(20), 0);
  assert.equal(at(34), 14);
  assert.equal(at(35), undefined, "the title is back");
  assert.equal(at(54.9), undefined);
  assert.equal(at(55), 0, "and, still alone, the run plays again");
});

test("with motion off the title just waits, however long", () => {
  assert.equal(effectsOf("reduced").attract, false);
  assert.equal(effectsOf("full").attract, true);
  for (const idle of [0, 20, 27, 55, 600])
    assert.equal(attractAt({ idle, motion: false }), undefined);
});

test("the hero runs in from the left, stays in sight, and runs out to the right", () => {
  for (const width of WIDTHS) {
    const onStage = (t: number) => {
      const { hero, camX } = sceneOf({ t, width });
      return hero.x - camX;
    };
    assert.ok(onStage(0) <= -16, `out of sight at first, ${width} wide`);
    assert.ok(onStage(ATTRACT.run) >= width, `gone at the end, ${width} wide`);
    for (const t of ticks.filter((t) => t > 1.5 && t < ATTRACT.run - 1.5))
      assert.ok(onStage(t) > 0 && onStage(t) < width - 16, `in sight at ${t}, ${width} wide`);
  }
});

test("every foe comes in from off stage, falls to a shot, and none ever touches the hero", () => {
  for (const width of WIDTHS) {
    const seen = new Set<number>();
    for (const t of ticks) {
      const { hero, foes, camX } = sceneOf({ t, width });
      for (const foe of foes) {
        if (!seen.has(foe.id)) assert.ok(foe.x - camX > width - 16, `foe ${foe.id} walks in`);
        seen.add(foe.id);
        const apart = Math.abs(foe.x - hero.x) > 16 || Math.abs(foe.lift - hero.lift) > 18;
        assert.ok(apart, `foe ${foe.id} at ${t}, ${width} wide`);
      }
    }
    assert.ok(seen.size >= 8, `${seen.size} foes make a show`);
    assert.equal(sceneOf({ t: ATTRACT.run, width }).foes.length, 0, "all down by the end");
  }
});

test("the same second always shows the same scene, and the camera never leaves any map", () => {
  assert.deepEqual(sceneOf({ t: 7.3, width: 320 }), sceneOf({ t: 7.3, width: 320 }));
  for (const map of MAPS)
    assert.ok(sceneOf({ t: ATTRACT.run, width: 420 }).camX + 420 <= map.length, map.id);
});

test("the scene is only a picture: it carries no score, no save and no egg", () => {
  assert.deepEqual(Object.keys(sceneOf({ t: 5, width: 320 })).sort(), [
    "bangs",
    "camX",
    "foes",
    "hero",
    "shots",
  ]);
});
