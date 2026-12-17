import assert from "node:assert/strict";
import test from "node:test";

import { MAPS } from "../src/campaign/domain/levels/index.ts";
import {
  falls,
  gcBlow,
  healthAfter,
  healthOf,
  isRoot,
  litSeam,
  prunable,
  seamBlow,
  SUDO,
  sudoAt,
} from "../src/combat/domain/bosses.ts";
import { toughen } from "../src/director/domain/director.ts";

test("the monolith is extracted least coupled first, and a blow off the seam barely dents it", () => {
  assert.equal(litSeam([0, 0, 20, 30]), 2);
  assert.equal(litSeam([0, 0, 0, 0]), -1);
  assert.equal(seamBlow({ lit: 1, row: 1, damage: 10 }), 10);
  assert.equal(seamBlow({ lit: 1, row: 3, damage: 10 }), 1);
});

test("as root, for the sudo window, a blow on any seam lands in full; the window opens once the seams show", () => {
  assert.equal(seamBlow({ lit: 1, row: 3, damage: 10, root: true }), 10);
  const token = { held: true };
  assert.equal(sudoAt(token, { mechanic: "strangler", phase: 1, now: 5 }).openedAt, undefined);
  const open = sudoAt(token, { mechanic: "strangler", phase: SUDO.phase, now: 5 });
  assert.equal(open.openedAt, 5);
  assert.equal(isRoot(open, 5 + SUDO.window / 2), true);
  assert.equal(isRoot(open, 5 + SUDO.window), false);
  assert.equal(isRoot({ held: true }, 5), false); // held, not yet opened
});

test("a package goes only once nothing imports it: leaves first, the root last", () => {
  const packages = [
    { name: "APP", health: 1 },
    { name: "UTILS", parent: "APP", health: 1 },
    { name: "LODASH", parent: "UTILS", health: 1 },
  ];
  const alive = new Set(["APP", "UTILS", "LODASH"]);
  assert.equal(prunable({ packages, alive, name: "APP" }), false);
  assert.equal(prunable({ packages, alive, name: "LODASH" }), true);
  alive.delete("LODASH");
  assert.equal(prunable({ packages, alive, name: "UTILS" }), true);
});

test("a leak shrugs off blows while referenced; unreferenced, a sweep hits hardest", () => {
  const spec = { referenced: 0.2, sweep: 3 };
  assert.equal(gcBlow({ damage: 10, referenced: true, blast: true, spec }), 2);
  assert.equal(gcBlow({ damage: 10, referenced: false, blast: false, spec }), 10);
  assert.equal(gcBlow({ damage: 10, referenced: false, blast: true, spec }), 30);
});

test("every boss has its mechanic, and its health is its parts' health", () => {
  for (const map of MAPS) {
    const { mechanic, hp } = map.boss;
    const parts = healthOf(mechanic);
    if (mechanic.kind !== "gc") assert.equal(parts, hp, map.id);
  }
  assert.deepEqual(MAPS.map((m) => m.boss.mechanic.kind).sort(), ["gc", "prune", "strangler"]);
});

// A seeded random, so a failing fight can be played again.
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 2 ** 32;
  return seed / 2 ** 32;
};

// The parts of each boss made of parts, at a heat, as the game builds them.
const partsAt = (by: number) =>
  MAPS.flatMap((map) => {
    const { mechanic, hp } = map.boss;
    const scale = toughen(hp, by) / hp;
    if (mechanic.kind === "strangler")
      return [
        { id: map.id, healths: mechanic.seams.map((s) => s.health * scale) },
        // A shortcut owed adds the shared database as one more seam.
        {
          id: `${map.id}+db`,
          healths: [20, ...mechanic.seams.map((s) => s.health)].map((h) => h * scale),
        },
      ];
    if (mechanic.kind === "prune")
      return [{ id: map.id, healths: mechanic.packages.map((p) => p.health * scale) }];
    return [];
  });

test("a boss made of parts falls exactly when its last part goes, at every heat", () => {
  const random = seeded(42);
  let drifted = 0;
  for (const level of [0, 1, 2, 3, 4, 5, 6])
    for (const { id, healths } of partsAt(0.85 + 0.35 * level))
      for (let run = 0; run < 200; run++) {
        const parts = [...healths];
        const max = parts.reduce((n, h) => n + h, 0);
        let [hp, total] = [max, max];
        for (const [i] of parts.entries())
          while ((parts[i] ?? 0) > 0) {
            const dealt = Math.min(parts[i] ?? 0, random() * 4);
            parts[i] = (parts[i] ?? 0) - dealt;
            total -= dealt; // the old running total, kept to show the drift
            hp = healthAfter({ parts: parts.reduce((n, h) => n + h, 0), hp, change: -dealt, max });
            assert.ok(!falls({ hp, fighting: true }) || parts.every((h) => h <= 0), id);
          }
        assert.equal(hp, 0, `${id} at heat ${level}, run ${run}`);
        assert.ok(falls({ hp, fighting: true }), id);
        if (total > 0) drifted++;
      }
  assert.ok(drifted > 0, "a running total does drift: this test would catch the old bug");
});

test("a part that grows back puts its health back on the boss, never above the parts", () => {
  const parts = [0, 0, 18];
  const hp = healthAfter({ parts: 18 + 18, hp: 18, change: 18, max: 150 });
  assert.equal(hp, 36);
  assert.equal(
    healthAfter({ parts: parts.reduce((n, h) => n + h, 0), hp: 99, change: 5, max: 150 }),
    18,
  );
});

test("a boss without parts keeps a running health, healed no higher than its max", () => {
  assert.equal(healthAfter({ parts: undefined, hp: 50, change: -10, max: 80 }), 40);
  assert.equal(healthAfter({ parts: undefined, hp: 78, change: 4, max: 80 }), 80);
  assert.equal(healthAfter({ parts: undefined, hp: 2, change: -10, max: 80 }), -8);
});

test("a boss falls once: blows on a boss already falling do not fell it again", () => {
  assert.equal(falls({ hp: 0, fighting: true }), true);
  assert.equal(falls({ hp: -3, fighting: true }), true);
  assert.equal(falls({ hp: 0, fighting: false }), false);
  assert.equal(falls({ hp: 1e-12, fighting: true }), false);
});

test("every boss can be beaten: the monolith's seams and the tree's packages all come off", () => {
  for (const map of MAPS) {
    const { mechanic } = map.boss;
    if (mechanic.kind === "strangler") {
      const healths = mechanic.seams.map((s) => s.health);
      for (let lit = litSeam(healths); lit !== -1; lit = litSeam(healths)) healths[lit] = 0;
      assert.ok(
        healths.every((h) => h === 0),
        map.id,
      );
    }
    if (mechanic.kind === "prune") {
      const { packages } = mechanic;
      const alive = new Set(packages.map((p) => p.name));
      for (let round = 0; round < packages.length && alive.size > 0; round++)
        for (const name of [...alive]) if (prunable({ packages, alive, name })) alive.delete(name);
      assert.equal(alive.size, 0, `${map.id}: a package nothing can prune`);
    }
  }
});
