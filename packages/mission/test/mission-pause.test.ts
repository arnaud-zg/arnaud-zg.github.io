import assert from "node:assert/strict";
import test from "node:test";

import type { Phase } from "../src/arcade/domain/phases.ts";
import { pausable } from "../src/arcade/domain/phases.ts";

const FIGHT: readonly Phase[] = ["play", "warning", "fall"];

test("the player can pause the fight, the brief, the continue countdown and the debrief", () => {
  for (const phase of [...FIGHT, "brief", "continue", "clear"] as const)
    assert.equal(pausable({ phase, by: "player" }), true, phase);
});

test("a phone call pauses the brief and the countdown, where time costs the player something", () => {
  for (const phase of [...FIGHT, "brief", "continue"] as const)
    assert.equal(pausable({ phase, by: "page" }), true, phase);
});

test("leaving for the post that opens never pauses the debrief the player comes back to", () => {
  assert.equal(pausable({ phase: "clear", by: "page" }), false);
});

test("a screen that already waits, or ends by itself, has nothing to pause", () => {
  for (const phase of ["boot", "title", "select", "over"] as const)
    for (const by of ["player", "page"] as const)
      assert.equal(pausable({ phase, by }), false, `${phase}, ${by}`);
});
