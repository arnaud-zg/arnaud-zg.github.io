// Behind ?perf: samples each frame of a fight, and prints the histogram at the debrief.
import { Histogram, reportOf } from "../domain/perf.ts";

const empty = () => ({
  frames: new Histogram(),
  finale: new Histogram(),
  work: new Histogram(),
});

export class Perf {
  private seen = empty();

  // `frame`: since the last one; `work`: what the game took of it; `finale`: the boss is falling.
  sample({ frame, work, finale }: { frame: number; work: number; finale: boolean }) {
    this.seen.frames.add(frame);
    this.seen.work.add(work);
    if (finale) this.seen.finale.add(frame);
  }

  // The whole report in the console; the verdict back, for a device with no console at hand.
  print() {
    const report = reportOf(this.seen);
    this.seen = empty(); // each map is measured alone
    console.info(report.join("\n"));
    return report.at(0) ?? "";
  }
}
