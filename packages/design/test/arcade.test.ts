import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { PULSE, pulsesOf, RHYTHM } from "../src/arcade.ts";

test("arcade hint: it hums ten pulses a cycle, two of them long, twice over, then stays still", () => {
  const once = pulsesOf(1);
  assert.equal(once.length, 10);
  assert.equal(once.filter((p) => p.lit === PULSE.long).length, 2);
  assert.deepEqual(RHYTHM.slice(0, 4), ["short", "short", "short", "short"], "up up, down down");
  assert.deepEqual(
    RHYTHM.slice(4, 8),
    ["short", "long", "short", "long"],
    "left right, left right",
  );
  assert.equal(pulsesOf().length, 10 * PULSE.cycles);
});

test("arcade hint: no pulse lights before the one before it has gone out", () => {
  const pulses = pulsesOf();
  pulses.slice(1).forEach((p, i) => {
    const before = pulses[i];
    assert.ok(p.at >= before.at + before.lit + PULSE.gap, `pulse ${i + 1}`);
  });
});

test("arcade hint: a labelled button in the tab order, 44 px to hit, that says there is a code and not which", () => {
  const source = readFileSync(
    new URL("../src/components/ArcadeHint.astro", import.meta.url),
    "utf8",
  );
  assert.match(
    source,
    /<button type="button" class="arcade-hint" aria-label=\{label\} title=\{label\}>/,
  );
  assert.match(source, /width: 44px;\s+height: 44px;/);
  assert.match(source, /cursor: default;/, "a press does nothing, so no hand");
  assert.doesNotMatch(source, /\.arcade-hint:hover/, "only the rhythm answers a hover");
  assert.match(source, /aria-hidden="true"/, "the drawing is not read out");
  assert.doesNotMatch(source, /konami|↑|arrow/i, "the label and the glyph keep the secret");
  assert.match(source, /prefers-reduced-motion: reduce/, "it keeps still when asked");
});
