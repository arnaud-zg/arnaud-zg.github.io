import assert from "node:assert/strict";
import test from "node:test";

import type { Spawn } from "../src/campaign/domain/map.ts";
import { greenfield } from "../src/campaign/domain/levels/greenfield.ts";
import { MAPS } from "../src/campaign/domain/levels/index.ts";
import {
  beatsOf,
  CHECKS,
  pacingReport,
  restOf,
  RULES,
  spawnTimesOf,
} from "../src/campaign/domain/pacing.ts";
import { trimWave } from "../src/director/domain/difficulty.ts";
import { HEAT, tuningOf } from "../src/director/domain/director.ts";
import { BAR, barOf, BOSS_TEMPO } from "../src/music/domain/song.ts";

const reports = MAPS.map((map) => pacingReport(map));
const onGrid = (seconds: number, half: number) =>
  Math.abs(seconds - Math.round(seconds / half) * half) < 1e-9;

// The six assertions of docs/design.md ("The pacing test"), one test each, over the three maps.
for (const check of CHECKS)
  test(`every map holds: ${check.says}`, () => {
    for (const r of reports) assert.ok(r.passes[check.id], `${r.id} fails: ${check.says}`);
  });

test("every map opens at one foe at a time for at least eight bars", () => {
  for (const r of reports)
    assert.ok(r.opening >= RULES.opening, `${r.id} climbs at ${r.opening.toFixed(1)} bars`);
});

test("a par run of each map, boss included, lands within a fifth of the map's par", () => {
  for (const [i, r] of reports.entries()) {
    const par = MAPS[i]?.par ?? 0;
    assert.ok(Math.abs(r.par - par) / par <= 0.2, `${r.id}: ${r.par.toFixed(0)} s against ${par}`);
  }
});

test("a wave trimmed at Intern keeps its beat positions", () => {
  // Given the first lock of Greenfield, with the most help the ladder gives
  const lock = greenfield.events.find((e) => e.kind === "lock");
  assert.ok(lock);
  const { half } = beatsOf(greenfield.music);
  // When each group loses foes from its end
  const trimmed = trimWave(lock.wave, "intern");
  // Then the foes that stay enter exactly when they did in the full wave
  assert.ok(trimmed.length > 0 && trimmed.length < lock.wave.length);
  for (const s of trimmed) {
    const full: Spawn | undefined = lock.wave.find((w) => w.foe === s.foe && w.delay === s.delay);
    assert.ok(full, s.foe);
    const times = spawnTimesOf(s, { half });
    assert.deepEqual(times, spawnTimesOf(full, { half }).slice(0, times.length));
  }
});

test("a spawn's foes enter on half bars, and at ease a wave spreads by whole half bars", () => {
  const half = beatsOf(greenfield.music).half;
  const s: Spawn = { foe: "bug", n: 3, gap: 2 * half, delay: half };
  // On the beat as written
  assert.deepEqual(
    spawnTimesOf(s, { half }).map((t) => Math.round(t / half)),
    [1, 3, 5],
  );
  // At the lowest heat the pace stretches the gaps, and every foe still lands on a half bar
  const eased = spawnTimesOf(s, { half, pace: tuningOf(HEAT.floor).pace });
  assert.ok(eased.every((t) => onGrid(t, half)));
  assert.ok((eased.at(-1) ?? 0) > (spawnTimesOf(s, { half }).at(-1) ?? 0));
  // A gap written under half a bar is lifted to one
  assert.deepEqual(spawnTimesOf({ foe: "bug", n: 2, gap: 0.1 }, { half }), [0, half]);
});

test("the boss rests a whole bar in its first phase at par heat and never under half a bar", () => {
  const bar = barOf(greenfield.music, true);
  assert.ok(Math.abs(bar - BAR * greenfield.music.step * BOSS_TEMPO) < 1e-9);
  // At par heat the rests are the phases' bars
  for (const phase of greenfield.boss.phases)
    assert.ok(Math.abs(restOf({ bars: phase.rest, bar, scale: 1 }) - phase.rest * bar) < 1e-9);
  // At the hottest heat the last phase still rests half a bar, on the beat
  const hottest = restOf({ bars: 0.5, bar, scale: tuningOf(HEAT.max).rest });
  assert.ok(Math.abs(hottest - 0.5 * bar) < 1e-9);
  // At the coolest heat the first phase rests longer, still on a beat (a quarter bar)
  const coolest = restOf({ bars: 1, bar, scale: tuningOf(HEAT.floor).rest });
  assert.ok(coolest > bar && onGrid(coolest, bar / 4));
});

test("the breather before each boss holds a teammate, a prop or a crate up on a ledge", () => {
  for (const r of reports) {
    assert.ok(r.breather.secret, r.id);
    assert.ok(r.breather.seconds >= RULES.breather.min, `${r.id}: ${r.breather.seconds}`);
  }
});

test("every map rises to a set piece at intensity 3 before its boss", () => {
  for (const r of reports)
    assert.ok(
      r.runs.some((run) => run.intensity === 3),
      r.id,
    );
});
