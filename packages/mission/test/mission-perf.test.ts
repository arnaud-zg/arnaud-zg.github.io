import assert from "node:assert/strict";
import test from "node:test";

import { BUDGET, Histogram, reportOf } from "../src/arcade/domain/perf.ts";

const of = (...samples: number[]) => {
  const h = new Histogram();
  samples.forEach((ms) => h.add(ms));
  return h;
};
const many = (n: number, ms: number) => Array.from({ length: n }, () => ms);

test("a run holds the budget when 95 frames in 100 fit a 60 Hz screen, even on a clock in whole ms", () => {
  assert.equal(of(...many(95, 16.67), ...many(5, 33.3)).within(BUDGET.frame), 0.95);
  assert.equal(of(...many(90, 16.67), ...many(10, 33.3)).within(BUDGET.frame), 0.9);
  assert.equal(of(17, 16).within(BUDGET.frame), 1, "Safari rounds 16.67 up to 17");
});

test("the histogram gives the frame 95 in 100 stay under, the worst one, and counts them all", () => {
  const h = of(...many(60, 8), ...many(35, 16.6), ...many(4, 25), 61);
  assert.equal(h.count, 100);
  assert.equal(h.percentile(0.5), 8);
  assert.equal(h.percentile(0.95), 16.6);
  assert.equal(h.worst, 61);
});

test("an empty histogram reports zeros instead of breaking the debrief", () => {
  const h = new Histogram();
  assert.deepEqual([h.count, h.percentile(0.95), h.worst, h.within(BUDGET.frame)], [0, 0, 0, 0]);
});

test("the report opens on the verdict, then the finale, the work a frame takes and the buckets", () => {
  const [verdict, ...rest] = reportOf({
    frames: of(...many(96, 16.6), ...many(4, 40)),
    finale: of(16.6, 40),
    work: of(...many(100, 4)),
  });
  assert.equal(verdict, "96.0% OF 100 FRAMES ON TIME · P95 16.6 MS · WORST 40.0 MS");
  assert.match(rest.join("\n"), /finale.*2 frames.*worst 40\.0 ms/);
  assert.match(rest.join("\n"), /work.*p95 4\.0 ms/);
  assert.match(rest.join("\n"), /<= 17\.7 ms +96/);
});
