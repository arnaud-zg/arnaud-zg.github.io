import assert from "node:assert/strict";
import test from "node:test";

import { saveStoreOf } from "../src/arcade/adapters/storage.save.ts";
import { NOTHING, recorded } from "../src/arcade/domain/save.ts";

// A storage in memory, and one that refuses everything, as a private window does.
const memory = (items: Partial<Record<string, string>> = {}) => ({
  items,
  getItem: (key: string) => items[key] ?? null,
  setItem: (key: string, value: string) => {
    items[key] = value;
  },
});
const refusing = {
  getItem: (): string | null => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("quota");
  },
};
const storeOf = (storage: Pick<Storage, "getItem" | "setItem">) =>
  saveStoreOf({ storage: () => storage });
const run = (score: number, more: { map?: string; cleared?: boolean } = {}) => ({
  map: "greenfield",
  cleared: true,
  ...more,
  score,
});

test("a first run on a map sets the best without claiming to beat one", () => {
  const { save, beaten } = recorded(NOTHING, run(1200));
  assert.deepEqual(save, { best: { greenfield: 1200 }, cleared: ["greenfield"] });
  assert.equal(beaten, false);
});

test("a run beats the best only with a higher score on the same map, and a lower one keeps it", () => {
  const first = recorded(NOTHING, run(1200)).save;
  const higher = recorded(first, run(1300));
  assert.equal(higher.beaten, true);
  assert.equal(higher.save.best.greenfield, 1300);
  for (const score of [1200, 900]) {
    const same = recorded(first, run(score));
    assert.equal(same.beaten, false, `${score} beats nothing`);
    assert.equal(same.save.best.greenfield, 1200);
  }
  const other = recorded(first, run(5000, { map: "ship-it" }));
  assert.equal(other.beaten, false, "another map has its own best");
  assert.deepEqual(other.save.best, { greenfield: 1200, "ship-it": 5000 });
});

test("a game over keeps its score and clears nothing; a map cleared twice is listed once", () => {
  const lost = recorded(NOTHING, run(700, { cleared: false })).save;
  assert.deepEqual(lost, { best: { greenfield: 700 }, cleared: [] });
  const twice = recorded(recorded(lost, run(800)).save, run(900)).save;
  assert.deepEqual(twice.cleared, ["greenfield"]);
  const after = recorded(twice, run(100, { cleared: false })).save;
  assert.deepEqual(after.cleared, ["greenfield"], "a later game over takes nothing back");
});

test("a review that costs more than the map earned saves zero, never a negative best", () => {
  assert.equal(recorded(NOTHING, run(-300)).save.best.greenfield, 0);
});

test("a best score is there on the next visit, under the key mission, beside the settings", () => {
  const storage = memory({ "mission-settings": '{"assist":true}' });
  assert.equal(storeOf(storage).record(run(1200)), false);
  assert.equal(storeOf(storage).record(run(1500)), true, "a new visit, the same save");
  assert.deepEqual(JSON.parse(storage.items.mission ?? ""), {
    best: { greenfield: 1500 },
    cleared: ["greenfield"],
  });
  assert.equal(storage.items["mission-settings"], '{"assist":true}', "the settings are untouched");
});

test("a corrupt save starts again from nothing, and the run in hand is kept", () => {
  for (const text of ["{not json", "[]", '{"best":{"greenfield":"lots"}}', "null"]) {
    const storage = memory({ mission: text });
    assert.equal(storeOf(storage).record(run(10)), false, text);
    assert.deepEqual(JSON.parse(storage.items.mission ?? ""), {
      best: { greenfield: 10 },
      cleared: ["greenfield"],
    });
  }
});

test("a browser that blocks storage ends the run as ever, and nothing throws", () => {
  assert.doesNotThrow(() => storeOf(refusing).record(run(1200)));
  const asking = saveStoreOf({
    storage: () => {
      throw new Error("no storage at all");
    },
  });
  assert.equal(asking.record(run(1200)), false);
});
