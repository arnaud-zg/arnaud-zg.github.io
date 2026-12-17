import assert from "node:assert/strict";
import test from "node:test";

import type { Tier } from "../src/director/domain/difficulty.ts";
import {
  ASSIST,
  crateOf,
  distanceFromPar,
  handOf,
  LADDER,
  LOOT,
  START,
  tierOf,
  TIERS,
  trimWave,
  TUNING,
} from "../src/director/domain/difficulty.ts";

// Greenfield's figures (campaign/domain/levels/greenfield.ts): 1900 units, par 180 s.
const GREENFIELD = { length: 1900, par: 180 };
const rank = (tier: Tier) => TIERS.indexOf(tier); // 0 is the most help, 3 the least
const rolls = Array.from({ length: 1000 }, (_, i) => i / 1000);

test("a player 27 s behind on Greenfield with one death lands on Senior", () => {
  // Halfway across, the par run has used 90 s; this player has used 117 and died once.
  const distance = distanceFromPar({
    ...GREENFIELD,
    x: 950,
    seconds: 117,
    deaths: 1,
    lives: 2,
  });
  assert.ok(Math.abs(distance - 0.35) < 1e-9, `${distance}`);
  assert.equal(tierOf(distance, START), "senior");
  // On par, no death, two lives: Staff, where every run starts.
  assert.equal(
    tierOf(distanceFromPar({ ...GREENFIELD, x: 950, seconds: 90, deaths: 0, lives: 2 }), undefined),
    START,
  );
  // A spare life counts a little ahead; ahead of par with none lost reads Principal.
  const ahead = distanceFromPar({ ...GREENFIELD, x: 1900, seconds: 150, deaths: 0, lives: 3 });
  assert.ok(ahead < (LADDER[0]?.upTo ?? 0), `${ahead} is ahead of par`);
  assert.equal(tierOf(ahead, START), "principal");
});

test("the tier moves one row per checkpoint, however far the run has drifted", () => {
  assert.equal(tierOf(9, "principal"), "staff", "a terrible minute costs one row, not three");
  assert.equal(tierOf(9, "staff"), "senior");
  assert.equal(tierOf(9, "senior"), "intern");
  assert.equal(tierOf(9, "intern"), "intern", "and the ladder has a last rung");
  assert.equal(tierOf(-9, "intern"), "senior", "a great minute earns one row back");
  assert.equal(tierOf(-9, "principal"), "principal");
  assert.equal(tierOf(0, undefined), START, "map 1 starts on Staff");
  assert.equal(tierOf(0.3, "senior"), "senior", "a run that stays where it is, stays");
});

test("every column is monotonic across tiers: up a tier is never easier", () => {
  for (let i = 1; i < TIERS.length; i++) {
    const [low, high] = [TUNING[TIERS[i - 1] ?? "intern"], TUNING[TIERS[i] ?? "principal"]];
    const at = `${TIERS[i - 1]} to ${TIERS[i]}`;
    assert.ok(high.heat.floor >= low.heat.floor && high.heat.ceiling >= low.heat.ceiling, at);
    assert.ok(high.warn <= low.warn && high.choiceWarn <= low.choiceWarn, `telegraph, ${at}`);
    assert.ok(high.safe <= low.safe, `safe time, ${at}`);
    assert.ok(high.shooters >= low.shooters && high.kinds >= low.kinds, `foes, ${at}`);
    assert.ok(high.trim <= low.trim, `trim, ${at}`);
    assert.ok(Number(high.keepWeapon) <= Number(low.keepWeapon), `weapon kept, ${at}`);
    // The help in a crate never grows up the ladder, and the empty crate never shrinks.
    assert.ok(high.crate.life <= low.crate.life, `lives in crates, ${at}`);
    assert.ok(high.crate.nothing >= low.crate.nothing, `empty crates, ${at}`);
  }
});

test("the crate odds of every tier sum to 1, and every roll opens on one of them", () => {
  for (const tier of TIERS) {
    const odds = TUNING[tier].crate;
    const sum = LOOT.reduce((s, loot) => s + odds[loot], 0);
    assert.ok(Math.abs(sum - 1) < 1e-9, `${tier}: ${sum}`);
    for (const loot of LOOT) {
      const drawn = rolls.filter((roll) => crateOf(tier, roll) === loot).length / rolls.length;
      assert.ok(
        Math.abs(drawn - odds[loot]) < 0.002,
        `${tier} ${loot}: ${drawn} for ${odds[loot]}`,
      );
    }
  }
});

test("a Principal never draws a life, and an Intern never opens an empty crate", () => {
  assert.ok(rolls.every((roll) => crateOf("principal", roll) !== "life"));
  assert.ok(rolls.every((roll) => crateOf("intern", roll) !== "nothing"));
  assert.ok(rolls.every((roll) => crateOf("senior", roll) !== "nothing"));
  const empty = rolls.filter((roll) => crateOf("principal", roll) === "nothing").length;
  assert.equal(empty, 200, "a Principal finds the banana one time in five");
  assert.equal(crateOf("intern", 0.999999), "life", "and the last sliver of a roll still lands");
});

test("Assist never lets a telegraph under 650 ms, caps the tier at Senior, and leaves no number of the run behind", () => {
  for (const tier of TIERS) {
    const hand = handOf(tier, true);
    assert.ok(hand.warn >= 0.65 - 1e-9, `${tier}: ${hand.warn}`);
    assert.ok(
      hand.warn + hand.choiceWarn >= 0.65,
      `${tier}, a choice: ${hand.warn + hand.choiceWarn}`,
    );
    assert.ok(rank(hand.tier) <= rank(ASSIST.cap), `${tier} capped at ${hand.tier}`);
    assert.equal(hand.safe, TUNING[hand.tier].safe + ASSIST.safe);
    assert.deepEqual([hand.speed, hand.shield], [0.85, 1]);
  }
  assert.equal(handOf("principal", true).tier, "senior");
  assert.equal(handOf("intern", true).tier, "intern", "a cap never lifts");
  // Off, the hand is the tier's row, untouched: no margin, full speed, no shield.
  for (const tier of TIERS) {
    const off = handOf(tier, false);
    assert.deepEqual(off, { ...TUNING[tier], tier, speed: 1, shield: 0 });
  }
});

test("a death never moves the tier up", () => {
  const run = { ...GREENFIELD, x: 950, lives: 2 };
  for (const last of TIERS)
    for (let seconds = 0; seconds <= 240; seconds += 5) {
      const before = tierOf(distanceFromPar({ ...run, seconds, deaths: 0 }), last);
      const after = tierOf(distanceFromPar({ ...run, seconds, deaths: 1 }), last);
      assert.ok(rank(after) <= rank(before), `${last}, ${seconds} s: ${before} then ${after}`);
    }
  // Nor does a lost life, read on its own.
  for (const last of TIERS)
    assert.ok(
      rank(tierOf(distanceFromPar({ ...run, seconds: 90, deaths: 0, lives: 1 }), last)) <=
        rank(tierOf(distanceFromPar({ ...run, seconds: 90, deaths: 0, lives: 2 }), last)),
    );
});

test("a wave is trimmed to the tier: the last of each group stays home at Intern and Senior, and only so many foe kinds come", () => {
  // Greenfield's first lock, as written.
  const wave = [
    { foe: "drone", n: 2, gap: 1.8 },
    { foe: "robot", n: 2, gap: 2, delay: 1.2 },
    { foe: "bug", n: 3, gap: 0.8, delay: 4 },
  ] as const;
  assert.deepEqual(trimWave(wave, "intern"), [{ foe: "drone", n: 1, gap: 1.8 }]);
  assert.deepEqual(trimWave(wave, "senior"), [
    { foe: "drone", n: 1, gap: 1.8 },
    { foe: "robot", n: 1, gap: 2, delay: 1.2 },
  ]);
  assert.deepEqual(
    trimWave(wave, "staff"),
    wave.map((s) => ({ ...s })),
    "Staff meets the map as written",
  );
  assert.deepEqual(
    trimWave(wave, "principal"),
    wave.map((s) => ({ ...s })),
  );
  assert.deepEqual(
    trimWave([{ foe: "robot" }], "intern"),
    [{ foe: "robot", n: 1 }],
    "a lone foe always comes",
  );
  // The kinds are counted by first appearance, so a second group of a kind already in stays.
  const twice = [
    { foe: "bug", n: 2 },
    { foe: "drone", n: 1 },
    { foe: "bug", n: 4, delay: 3 },
  ];
  assert.deepEqual(trimWave(twice, "intern"), [
    { foe: "bug", n: 1 },
    { foe: "bug", n: 3, delay: 3 },
  ]);
});

test("lives in hand read as ahead of par: a player doing well is never handed the easier game", () => {
  const run = { ...GREENFIELD, x: 950, seconds: 90, deaths: 0 };
  assert.ok(distanceFromPar({ ...run, lives: 5 }) < distanceFromPar({ ...run, lives: 2 }));
});
