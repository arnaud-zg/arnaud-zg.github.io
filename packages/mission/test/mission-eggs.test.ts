import assert from "node:assert/strict";
import test from "node:test";

import type { Event, Trigger } from "../src/campaign/domain/levels/catalog/eggs.ts";
import type { CodeKey } from "../src/input/domain/code.ts";
import { feed, HOLD, linesOf } from "../src/arcade/domain/hud.ts";
import {
  bannedIn,
  EGGS,
  eggsFiredBy,
  FRESH,
  GAP,
  stencilOf,
  stringsOf,
} from "../src/campaign/domain/levels/catalog/eggs.ts";
import { isRoot, seamBlow, SUDO, sudoAt } from "../src/combat/domain/bosses.ts";
import { codeKeyOf, readCode } from "../src/input/domain/code.ts";

// Monday 5 January 2026 at the given time; Friday 9 January for a weekday trigger.
const clock = (hm: string) => {
  const [h, m] = hm.replace("*", "10").split(":").map(Number);
  return new Date(2026, 0, 5, h, m);
};
// The event a trigger describes, so every egg can be asked to fire.
const eventFor = (t: Trigger): Event => {
  switch (t.kind) {
    case "code":
      return { kind: "code", code: t.code, screen: t.screen };
    case "place":
      return { kind: "place", map: t.map, how: "drop", x: (t.from + t.to) / 2 };
    case "count":
      return { kind: "count", what: t.what, n: t.n ?? (t.endsIn ? Number(t.endsIn[0]) : 1) };
    case "time":
      return {
        kind: "time",
        date: t.at ? clock(t.at[0] ?? "10:00") : new Date(2026, 0, 9, t.fromHour ?? 0, 30),
      };
    case "boss":
      return { kind: "boss", mechanic: t.mechanic, phase: 3, phases: 3, ratio: (t.below ?? 1) / 2 };
    case "crate":
      return { kind: "crate", stencil: t.stencil };
    case "colleague":
      return { kind: "colleague", id: t.id, deed: t.deed };
  }
};
const on = (map: string) => ({ ...FRESH, map });
const ids = (eggs: readonly { id: string }[]) => eggs.map((egg) => egg.id);

test("22 eggs fire from their triggers", () => {
  assert.equal(EGGS.length, 22);
  for (const egg of EGGS) {
    const map = egg.where === "anywhere" ? "greenfield" : egg.where;
    const { eggs } = eggsFiredBy(on(map), eventFor(egg.trigger), 100);
    assert.ok(ids(eggs).includes(egg.id), `${egg.id} did not fire from its trigger`);
  }
  const kinds = EGGS.map((egg) => egg.trigger.kind);
  assert.deepEqual(
    Object.fromEntries(
      ["code", "place", "count", "time", "boss", "crate", "colleague"].map((k) => [
        k,
        kinds.filter((kind) => kind === k).length,
      ]),
    ),
    { code: 4, place: 1, count: 8, time: 3, boss: 2, crate: 3, colleague: 1 },
  );
});

test("no egg punishes: a payoff only gives, or does nothing", () => {
  const gives = ["label", "labelAfter", "chime", "effect", "drop", "points", "review"];
  for (const egg of EGGS) {
    const { payoff } = egg;
    assert.ok(
      Object.keys(payoff).every((key) => gives.includes(key)),
      egg.id,
    );
    assert.ok((payoff.points ?? 0) >= 0, `${egg.id} takes points`);
    assert.ok((payoff.labelAfter ?? 0) >= 0, egg.id);
    if (payoff.drop) assert.ok(["life", "bombs", "pickups"].includes(payoff.drop), egg.id);
  }
});

test("every label passes the banned-text list, and the list catches the famous lines", () => {
  for (const text of stringsOf()) assert.equal(bannedIn(text), undefined, text);
  assert.equal(bannedIn("the cake is a lie"), "THE CAKE IS A LIE");
  assert.equal(bannedIn("I'm sorry, Dave."), "I'M SORRY DAVE");
  assert.equal(bannedIn("IT'S DANGEROUS TO GO ALONE! TAKE THIS."), "DANGEROUS TO GO ALONE");
  assert.equal(bannedIn("THE CAKE IS NOT A LIE"), undefined);
});

test("a cheat code never fires while a key is being remapped, nor over a key an action owns", () => {
  const typed = (keys: readonly string[], waiting = false, owned?: "fire" | "bomb") => {
    let history: readonly CodeKey[] = [];
    let done: string | undefined;
    for (const raw of keys) {
      const key = codeKeyOf({ raw, owned, screen: "title", waiting });
      if (key === undefined) continue;
      ({ history, done } = readCode(history, key));
    }
    return done;
  };
  assert.equal(typed(["i", "d", "d", "q", "d"]), "cheat");
  assert.equal(typed(["i", "d", "d", "q", "d"], true), undefined);
  assert.equal(typed(["i", "d", "d", "q", "d"], false, "fire"), undefined); // D fires on the title
  assert.equal(typed(["i", "d", "d", "q", "d"], false, "bomb"), "cheat"); // bomb does nothing there
  // Arrows always speak: the cursor moving is no harm. The code in pause is read the same way.
  assert.equal(codeKeyOf({ raw: "ArrowUp", owned: "fire", screen: "pause", waiting: false }), "up");
  assert.equal(
    codeKeyOf({ raw: "ArrowUp", owned: "fire", screen: "pause", waiting: true }),
    undefined,
  );
});

test("an egg fires once per run unless the catalog says repeatable", () => {
  const paused: Event = { kind: "count", what: "paused", n: 1 };
  const first = eggsFiredBy(on("greenfield"), paused, 10);
  assert.deepEqual(ids(first.eggs), ["coffee"]);
  assert.deepEqual(ids(eggsFiredBy(first.state, paused, 30).eggs), []);
  const shield: Event = { kind: "count", what: "shield", n: 1 };
  const once = eggsFiredBy(on("greenfield"), shield, 10);
  assert.deepEqual(ids(once.eggs), ["machine", "chime"]); // a secret without a chime brings the chime
  assert.deepEqual(ids(eggsFiredBy(once.state, shield, 30).eggs), ["machine", "chime"]);
});

test("two eggs never fire within five seconds, and a blocked one is not spent", () => {
  const mate: Event = { kind: "count", what: "mate", n: 1 };
  const shield: Event = { kind: "count", what: "shield", n: 1 };
  const first = eggsFiredBy(on("greenfield"), mate, 10);
  assert.deepEqual(ids(first.eggs), ["alone", "chime"]);
  const soon = eggsFiredBy(first.state, shield, 10 + GAP - 1);
  assert.deepEqual(ids(soon.eggs), []);
  assert.deepEqual(ids(eggsFiredBy(soon.state, shield, 10 + GAP).eggs), ["machine", "chime"]);
  // A once-a-run egg blocked by the gap keeps its turn.
  const late = eggsFiredBy(first.state, { kind: "crate", stencil: "CAKE" }, 11);
  assert.deepEqual(ids(late.eggs), []);
  assert.deepEqual(ids(eggsFiredBy(late.state, { kind: "crate", stencil: "CAKE" }, 20).eggs), [
    "cake",
    "chime",
  ]);
});

test("a chime alone starts no gap: the coin at the pause never blocks the code typed there", () => {
  const paused = eggsFiredBy(on("greenfield"), { kind: "count", what: "paused", n: 1 }, 10);
  assert.deepEqual(ids(paused.eggs), ["coffee"]);
  const code: Event = { kind: "code", code: "konami", screen: "pause" };
  assert.deepEqual(ids(eggsFiredBy(paused.state, code, 10).eggs), ["night"]);
});

test("an egg of one map fires only there", () => {
  const sudo: Event = { kind: "crate", stencil: "SUDO" };
  assert.deepEqual(ids(eggsFiredBy(on("greenfield"), sudo, 10).eggs), []);
  assert.deepEqual(ids(eggsFiredBy(on("ship-it"), sudo, 10).eggs), ["sudo"]);
  const drop: Event = { kind: "place", map: "deep-dive", how: "drop", x: 330 };
  assert.deepEqual(ids(eggsFiredBy(on("deep-dive"), drop, 10).eggs), ["room404"]);
  assert.deepEqual(ids(eggsFiredBy(on("deep-dive"), { ...drop, x: 900 }, 10).eggs), []);
});

test("the clock's eggs: leet o'clock, the answer, and a Friday after four", () => {
  const at = (date: Date) => ids(eggsFiredBy(on("greenfield"), { kind: "time", date }, 10).eggs);
  assert.deepEqual(at(clock("13:37")), ["leet"]);
  assert.deepEqual(at(clock("04:04")), ["leet"]);
  assert.deepEqual(at(clock("16:42")), ["answer"]);
  assert.deepEqual(at(new Date(2026, 0, 9, 17, 0)), ["friday", "chime"]); // Friday 9 January
  assert.deepEqual(at(new Date(2026, 0, 9, 15, 59)), []);
  assert.deepEqual(at(new Date(2026, 0, 5, 17, 0)), []); // a Monday
});

test("a map's score ending in the right digits is nice; the first mate and the rest count too", () => {
  const score = (n: number) =>
    ids(eggsFiredBy(on("greenfield"), { kind: "count", what: "score", n }, 10).eggs);
  assert.deepEqual(score(21337), ["nice", "chime"]);
  assert.deepEqual(score(5404), ["nice", "chime"]);
  assert.deepEqual(score(1042), ["nice", "chime"]);
  assert.deepEqual(score(1000), []);
  const mate = (n: number) =>
    ids(eggsFiredBy(on("greenfield"), { kind: "count", what: "mate", n }, 10).eggs);
  assert.deepEqual(mate(1), ["alone", "chime"]);
  const second = eggsFiredBy(on("greenfield"), { kind: "count", what: "mate", n: 1 }, 10).state;
  assert.deepEqual(ids(eggsFiredBy(second, { kind: "count", what: "mate", n: 2 }, 20).eggs), []);
});

test("the boss's eggs: the last phase once, the words under a tenth of its health", () => {
  const boss = (phase: number, ratio: number): Event => ({
    kind: "boss",
    mechanic: "strangler",
    phase,
    phases: 3,
    ratio,
  });
  const early = eggsFiredBy(on("ship-it"), boss(2, 0.5), 10);
  assert.deepEqual(ids(early.eggs), []);
  const last = eggsFiredBy(early.state, boss(3, 0.25), 20);
  assert.deepEqual(ids(last.eggs), ["rmrf", "chime"]);
  assert.deepEqual(ids(eggsFiredBy(last.state, boss(3, 0.2), 21).eggs), []); // the gap, then once
  assert.deepEqual(ids(eggsFiredBy(last.state, boss(3, 0.05), 30).eggs), ["monolith"]);
  const leak: Event = { kind: "boss", mechanic: "gc", phase: 3, phases: 3, ratio: 0.05 };
  assert.deepEqual(ids(eggsFiredBy(on("deep-dive"), leak, 10).eggs), []);
});

test("a crate wears SUDO on the first parachute at staff, CAKE on the last ground crate, TAR by the roll", () => {
  const crate = {
    map: "ship-it",
    x: 500,
    lastX: 900,
    chute: false,
    chutes: 0,
    given: [],
    roll: 0.9,
    fired: [],
  };
  assert.equal(stencilOf({ ...crate, chute: true, tier: "staff" }), "SUDO");
  assert.equal(stencilOf({ ...crate, chute: true, tier: "principal" }), "SUDO");
  assert.equal(stencilOf({ ...crate, chute: true, tier: "senior" }), undefined);
  assert.equal(stencilOf({ ...crate, chute: true, tier: "staff", chutes: 1 }), undefined);
  assert.equal(stencilOf({ ...crate, chute: true, tier: "staff", map: "greenfield" }), undefined);
  assert.equal(stencilOf({ ...crate, tier: "intern", x: 900 }), "CAKE");
  assert.equal(stencilOf({ ...crate, tier: "intern", x: 900, fired: ["cake"] }), undefined);
  assert.equal(stencilOf({ ...crate, tier: "intern", roll: 0.1 }), "TAR");
  assert.equal(stencilOf({ ...crate, tier: "intern", roll: 0.1, fired: ["tar"] }), undefined);
  // Painted on a crate still standing: the next crate does not wear it too.
  assert.equal(stencilOf({ ...crate, tier: "intern", roll: 0.1, given: ["TAR"] }), undefined);
  assert.equal(stencilOf({ ...crate, tier: "intern" }), undefined);
});

test("the sudo window opens only in the named phase, on the strangler, once, and lands blows in full", () => {
  const held = { held: true };
  assert.equal(sudoAt(held, { mechanic: "strangler", phase: 1, now: 10 }).openedAt, undefined);
  assert.equal(sudoAt(held, { mechanic: "gc", phase: 2, now: 10 }).openedAt, undefined);
  assert.equal(
    sudoAt({ held: false }, { mechanic: "strangler", phase: 2, now: 10 }).openedAt,
    undefined,
  );
  const open = sudoAt(held, { mechanic: "strangler", phase: SUDO.phase, now: 10 });
  assert.equal(open.openedAt, 10);
  assert.equal(sudoAt(open, { mechanic: "strangler", phase: 3, now: 40 }), open); // never twice
  assert.equal(isRoot(open, 10 + SUDO.window - 0.1), true);
  assert.equal(isRoot(open, 10 + SUDO.window), false);
  assert.equal(seamBlow({ lit: 1, row: 3, damage: 10, root: true }), 10);
  assert.equal(seamBlow({ lit: 1, row: 3, damage: 10 }), 1);
});

test("an egg's words sit on the HUD for two seconds, then fade like any change", () => {
  const values = (egg: string | undefined) => ({
    arms: "ARMS P",
    bombs: "BOMB 10",
    lives: 2,
    score: undefined,
    skills: undefined,
    debt: undefined,
    chain: undefined,
    hits: undefined,
    egg,
    keys: undefined,
    tier: "intern 1.00",
  });
  let hud = feed({}, values(undefined), 0);
  hud = feed(hud, values("WORKS ON MY MACHINE"), 1);
  const line = (now: number) => linesOf(hud, now).find((l) => l.id === "egg");
  assert.equal(line(1.5)?.value, "WORKS ON MY MACHINE");
  assert.equal(line(1.5)?.alpha, 1);
  assert.ok((line(1 + HOLD.change - 0.1)?.alpha ?? 0) < 1); // fading out
  assert.equal(line(1 + HOLD.change), undefined);
});

test("no two eggs share a trigger", () => {
  const triggers = EGGS.map((egg) => JSON.stringify(egg.trigger));
  assert.equal(new Set(triggers).size, EGGS.length);
});
