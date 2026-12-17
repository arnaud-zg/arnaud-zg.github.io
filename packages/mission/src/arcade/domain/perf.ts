// The frame budget, measured (docs/publish.md): a histogram of how long frames take, in
// milliseconds, and the report a tester reads at the debrief. Behind ?perf only.
//
// A 60 Hz frame is 16.67 ms. Safari's clock ticks in whole milliseconds, so there an on-time frame
// reads 16 or 17: one millisecond of slack keeps it on time, far from a missed frame's 33.
export const BUDGET = { frame: 17.7, share: 0.95, worst: 50 } as const;

const EDGES = [8.4, BUDGET.frame, 25, 34.4, BUDGET.worst, Infinity]; // upper edges of the buckets printed
const TENTHS = 10; // samples are kept to a tenth of a millisecond, so memory never grows with a run

export class Histogram {
  private readonly counts = new Map<number, number>(); // tenths of a millisecond: how many
  count = 0;
  worst = 0;

  add(ms: number) {
    const key = Math.round(ms * TENTHS);
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
    this.count++;
    this.worst = Math.max(this.worst, ms);
  }

  // How many samples took `ms` or less.
  upTo(ms: number) {
    return [...this.counts].reduce((n, [key, some]) => (key <= ms * TENTHS ? n + some : n), 0);
  }
  // The share of samples at or under `ms`.
  within(ms: number) {
    return this.count ? this.upTo(ms) / this.count : 0;
  }
  // The time that this share of the samples stays under.
  percentile(share: number) {
    let seen = 0;
    for (const [key, some] of [...this.counts].sort(([a], [b]) => a - b)) {
      seen += some;
      if (seen >= this.count * share) return key / TENTHS;
    }
    return 0;
  }
}

const ms = (n: number) => n.toFixed(1);

// The verdict first, short enough for the stage; then the finale alone, the time the game itself
// takes in a frame, and the buckets.
export const reportOf = ({
  frames,
  finale,
  work,
}: {
  frames: Histogram;
  finale: Histogram;
  work: Histogram;
}): readonly string[] => [
  `${(frames.within(BUDGET.frame) * 100).toFixed(1)}% OF ${frames.count} FRAMES ON TIME · P95 ${ms(frames.percentile(BUDGET.share))} MS · WORST ${ms(frames.worst)} MS`,
  `finale: ${finale.count} frames, p95 ${ms(finale.percentile(BUDGET.share))} ms, worst ${ms(finale.worst)} ms`,
  `work a frame: p50 ${ms(work.percentile(0.5))} ms, p95 ${ms(work.percentile(BUDGET.share))} ms, worst ${ms(work.worst)} ms`,
  ...EDGES.map((edge, i) => {
    const some = frames.upTo(edge) - (i ? frames.upTo(EDGES[i - 1] ?? 0) : 0);
    const label = edge === Infinity ? ` > ${ms(BUDGET.worst)}` : `<= ${ms(edge)}`;
    return `${label} ms ${String(some).padStart(7)}`;
  }),
];
