import assert from "node:assert/strict";
import test from "node:test";

import type { Fight, Hud } from "../src/arcade/domain/hud.ts";
import { outlineOf } from "../src/arcade/domain/finale.ts";
import {
  feed,
  frameOf,
  HOLD,
  linesOf,
  litOf,
  mark,
  ROW,
  stripFor,
  TITLE_PIECES,
  titlePiecesOf,
  valuesOf,
  widthOfLine,
} from "../src/arcade/domain/hud.ts";
import { missionLabels } from "../src/arcade/domain/labels.ts";
import { deckOf, DEFAULT_KEYS, scaleOf, stripOf } from "../src/input/domain/controls.ts";

// A fight as the cabinet reports it: two lives, a rocket launcher, a score, no chain going.
const FIGHT: Fight = {
  words: missionLabels,
  hero: { weapon: "rocket", ammo: 45, bombs: 10 },
  lives: 2,
  score: 1900,
  degraded: false,
  skills: { got: 1, total: 5 },
  debt: 0,
  chain: 0,
  hits: 0,
  egg: undefined,
  keys: 0,
  tier: "staff",
  heat: 1.1,
};
const ids = (hud: Hud, now: number, debug = false) => linesOf(hud, now, debug).map((l) => l.id);
const ALWAYS = ["lives", "arms", "bombs"];

// The map opens at t = 0 on the baseline; at t = 5 everything that can change does.
const busy = () => {
  const start = feed({}, valuesOf(FIGHT), 0);
  return feed(
    start,
    valuesOf({
      ...FIGHT,
      score: 2400,
      skills: { got: 2, total: 5 },
      debt: 1,
      chain: 3,
      hits: 4,
      keys: 2,
    }),
    5,
  );
};

test("two seconds after the last change only lives, arms and bombs remain", () => {
  const hud = busy();
  assert.deepEqual(ids(feed({}, valuesOf(FIGHT), 0), 0.5), ALWAYS, "a map opens on the three");
  assert.deepEqual(
    ids(hud, 6.9),
    [...ALWAYS, "score", "skills", "debt", "chain", "hits", "keys"],
    "what changed shows",
  );
  const fading = linesOf(hud, 7 - HOLD.fade / 2).find((l) => l.id === "score");
  assert.ok(fading && Math.abs(fading.alpha - 0.5) < 1e-9, "and fades over its last 300 ms");
  assert.deepEqual(ids(hud, 7), ALWAYS);
  assert.deepEqual(ids(hud, 60), ALWAYS);
});

test("a lost life stays on screen longer than a score tick", () => {
  const start = feed({}, valuesOf(FIGHT), 0);
  const hud = feed(start, valuesOf({ ...FIGHT, lives: 1, score: 2000 }), 5);
  const at = (now: number) => linesOf(hud, now);
  assert.ok(
    at(5.5).some((l) => l.id === "score"),
    "the tick shows",
  );
  assert.ok(at(5.5).find((l) => l.id === "lives")?.fresh, "the lost life is lit");
  assert.ok(!at(7.5).some((l) => l.id === "score"), "the tick is gone at two seconds");
  assert.ok(at(7.5).find((l) => l.id === "lives")?.fresh, "the lost life is still lit");
  assert.ok(!at(5 + HOLD.life).find((l) => l.id === "lives")?.fresh, "then it settles");
  assert.ok(
    at(60).some((l) => l.id === "lives"),
    "and lives never leave the screen",
  );
});

test("a value that changes again restarts its hold", () => {
  const start = feed({}, valuesOf(FIGHT), 0);
  const once = feed(start, valuesOf({ ...FIGHT, score: 2000 }), 5);
  const twice = feed(once, valuesOf({ ...FIGHT, score: 2100 }), 6.5);
  const same = feed(once, valuesOf({ ...FIGHT, score: 2000 }), 6.5);
  assert.ok(ids(twice, 7.5).includes("score"), "2.5 s after the first change it is still up");
  assert.ok(!ids(same, 7.5).includes("score"), "a frame with the same value restarts nothing");
  assert.ok(!ids(twice, 8.5).includes("score"), "and it goes two seconds after the second");
  // The key strip after a pause: shown again by hand, with no change in what it says.
  const paused = mark(twice, "keys", 20);
  assert.ok(ids(paused, 21.9).includes("keys") && !ids(paused, 22).includes("keys"));
  assert.ok(!ids(twice, 21.9).includes("keys"), "and not without the mark");
});

test("the debug flag adds the tier line and nothing else", () => {
  const hud = busy();
  const plain = ids(hud, 6);
  const debug = ids(hud, 6, true);
  assert.deepEqual(
    debug.filter((id) => !plain.includes(id)),
    ["tier"],
  );
  assert.ok(!ids(hud, 60).includes("tier"), "and never without it");
  assert.equal(
    linesOf(hud, 60, true).find((l) => l.id === "tier")?.value,
    "staff 1.10",
    "the tier and the heat, for a tester",
  );
});

test("the title shows five pieces at most", () => {
  const pieces = titlePiecesOf({
    top: "NEXT OPERATION UNLOCKED",
    lead: 28,
    plate: 50,
    chapter: "CHAPTER 1 · GREENFIELD",
    press: missionLabels.press,
  });
  assert.equal(pieces.length, TITLE_PIECES, "five, with every optional line present");
  assert.equal(pieces.filter((p) => p.kind === "text").length, 3, "three lines of words");
});

test("the HUD takes at most 5% of the stage height on an iPhone SE (375 x 667)", () => {
  const { stage } = deckOf(375, 667, true);
  const scale = scaleOf(stage.w, stage.h);
  const [width, height] = [Math.ceil(stage.w / scale), Math.ceil(stage.h / scale)];
  const calm = linesOf(busy(), 60); // two seconds after the last change
  const { right, bottom } = frameOf(calm);
  assert.ok(bottom <= height * 0.05, `${bottom} of ${height} stage pixels`);
  assert.ok(right <= width, `${right} fits in ${width}`);
  assert.equal(ROW.height, 11);
  // Three heads at least, so a life lost or gained never moves the row.
  const lives = calm.find((l) => l.id === "lives");
  assert.ok(lives && widthOfLine(lives) === widthOfLine({ ...lives, value: 3 }));
});

test("the pistol shows no ammo counter and a chain under two shows nothing", () => {
  const pistol = { weapon: "pistol", ammo: Infinity, bombs: 10 } as const;
  const values = valuesOf({ ...FIGHT, hero: pistol, chain: 1, hits: 1 });
  assert.equal(values.arms, "ARMS P");
  assert.equal(values.chain, undefined);
  assert.equal(values.hits, undefined);
  assert.equal(values.debt, undefined, "no debt, no line");
  assert.equal(valuesOf(FIGHT).arms, "ARMS H 045");
  assert.equal(valuesOf({ ...FIGHT, degraded: true }).score, missionLabels.objectObject);
});

test("the hero's outline lights from the feet up with the energy in hand", () => {
  // A 4 by 6 block: its outline is the ring of empty pixels around it.
  const edge = outlineOf(Array.from({ length: 6 }, () => [true, true, true, true]));
  const lowest = Math.max(...edge.map((p) => p.y));
  assert.equal(litOf({ edge, height: 6, share: 0 }).length, 0, "empty, nothing lit");
  const half = litOf({ edge, height: 6, share: 0.5 });
  assert.ok(half.length > 0 && half.every((p) => p.y >= 3), "half full lights the lower half");
  const full = litOf({ edge, height: 6, share: 1 });
  assert.ok(full.some((p) => p.y === lowest) && full.some((p) => p.y <= 0), "full lights it all");
  assert.ok(full.length < edge.length, "every other pixel, so the sprite stays readable");
});

test("a narrow stage drops the keys the first stretch teaches before the pause key", () => {
  const strip = (room: number) =>
    stripFor({ keys: stripOf(DEFAULT_KEYS), words: missionLabels, room });
  const all = strip(600);
  assert.equal(all.keys.length, 8, "a wide stage shows every key");
  const { stage } = deckOf(375, 667, false); // a keyboard on an iPhone SE's 375 x 667
  const width = Math.ceil(stage.w / scaleOf(stage.w, stage.h));
  for (const room of [width - 8, 300, 220, 110, 60]) {
    const { keys, width: taken } = strip(room);
    assert.ok(
      keys.some(([, word]) => word === missionLabels.keyPause),
      `the pause key in ${room}`,
    );
    assert.ok(taken <= room, `${taken} fits ${room}`);
  }
});
