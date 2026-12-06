import assert from "node:assert/strict";
import test from "node:test";

import { chainNote } from "../src/music/domain/song.ts";

const C_MAJOR = new Set([0, 2, 4, 5, 7, 9, 11]);

test("a chain of kills climbs, note by note, and stays in C major", () => {
  const notes = Array.from({ length: 12 }, (_, i) => chainNote(i + 1));
  assert.ok(notes.every((n, i) => i === 0 || n >= (notes[i - 1] ?? 0)));
  assert.ok(notes.every((n) => C_MAJOR.has(n % 12)));
  assert.equal(chainNote(1), 72);
  assert.equal(chainNote(99), chainNote(11));
});
