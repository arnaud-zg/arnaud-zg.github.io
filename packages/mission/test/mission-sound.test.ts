import assert from "node:assert/strict";
import test from "node:test";

import { MAPS } from "../src/campaign/domain/levels/index.ts";
import { BAR, chainNote, chordAt, CYCLE, heatOf, hitsAt } from "../src/music/domain/song.ts";

const C_MAJOR = new Set([0, 2, 4, 5, 7, 9, 11]);

test("a chain of kills climbs, note by note, and stays in C major", () => {
  const notes = Array.from({ length: 12 }, (_, i) => chainNote(i + 1));
  assert.ok(notes.every((n, i) => i === 0 || n >= (notes[i - 1] ?? 0)));
  assert.ok(notes.every((n) => C_MAJOR.has(n % 12)));
  assert.equal(chainNote(1), 72);
  assert.equal(chainNote(99), chainNote(11));
});

const tune = MAPS[0]?.music;

test("every map's melodies fill the four chords and stay in C major", () => {
  for (const map of MAPS) {
    const { verse, chorus, groove } = map.music;
    assert.equal(verse.length, CYCLE, map.id);
    assert.equal(chorus.length, CYCLE, map.id);
    assert.equal(groove.length, BAR, map.id);
    assert.ok(
      [...verse, ...chorus].every((n) => n === 0 || C_MAJOR.has(n % 12)),
      map.id,
    );
  }
});

test("the chords go C, G, Am, F, one a bar, round and round", () => {
  const names = [0, 8, 16, 24, 32].map((step) => chordAt(step).name);
  assert.deepEqual(names, ["C", "G", "Am", "F", "C"]);
});

test("the song adds layers as the fight heats up", () => {
  assert.ok(tune);
  const voices = (heat: 0 | 1 | 2 | 3) => {
    const set = new Set<string>();
    for (let step = 0; step < CYCLE * 2; step++)
      for (const hit of hitsAt({ tune, step, heat })) set.add(hit.voice);
    return set;
  };
  assert.ok(!voices(0).has("kick") && !voices(0).has("snare"));
  assert.ok(voices(1).has("kick") && voices(1).has("lead"));
  assert.ok(voices(2).has("echo") && !voices(1).has("echo"));
});

test("the heat follows the fight: exploring, foes, a streak, the boss", () => {
  assert.equal(heatOf({ boss: false, foes: 0, chain: 0 }), 0);
  assert.equal(heatOf({ boss: false, foes: 2, chain: 1 }), 1);
  assert.equal(heatOf({ boss: false, foes: 2, chain: 3 }), 2);
  assert.equal(heatOf({ boss: true, foes: 0, chain: 0 }), 3);
});
