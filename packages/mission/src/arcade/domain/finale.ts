// The two showpieces, apart from the screen: the boss's finale and the hero's aura.

// The boss's end, in four beats: the pull, debris spiralling in; the feed, a point that burns
// brighter as it shrinks; the implosion, one white frame; the burst, a ring and shards flung out.
export const FINALE = { pull: 0.9, feed: 0.35, implode: 0.08, burst: 0.9 } as const;
export type Beat = "pull" | "feed" | "implode" | "burst" | "done";
const BEATS = ["pull", "feed", "implode", "burst"] as const;

// Which beat the finale is in `t` seconds after it began, and how far through it, 0 to 1.
export const beatOf = (t: number): { beat: Beat; k: number } => {
  let start = 0;
  for (const beat of BEATS) {
    const length = FINALE[beat];
    if (t < start + length) return { beat, k: Math.max(0, (t - start) / length) };
    start += length;
  }
  return { beat: "done", k: 1 };
};

// Where debris speck `i` of `n` is during the pull: it starts on a ring of radius `r` and
// winds in faster and faster to the centre, a turn and a half on the way.
export const spiralAt = ({ i, n, k, r }: { i: number; n: number; k: number; r: number }) => {
  const angle = (i / n) * Math.PI * 2 + k * k * Math.PI * 3;
  const radius = r * (1 - k) ** 1.5 * (0.75 + ((i * 7) % 5) / 16);
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.7 };
};

// The outline of a sprite: every empty pixel that touches a filled one, so a glow can trace
// the hero's own shape. `filled` is row by row, true where the sprite has a pixel.
export const outlineOf = (filled: readonly (readonly boolean[])[]) => {
  const at = (x: number, y: number) => filled.at(y)?.at(x) === true && x >= 0 && y >= 0;
  const edge: { x: number; y: number }[] = [];
  const h = filled.length;
  const w = Math.max(0, ...filled.map((row) => row.length));
  for (let y = -1; y <= h; y++)
    for (let x = -1; x <= w; x++)
      if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)))
        edge.push({ x, y });
  return edge;
};

// With a full bar of energy the hero burns: each outline pixel flickers on its own beat, and
// the top ones lick a pixel higher, like a flame. `i` the pixel's number, `t` the clock.
export const flameOf = ({ i, t }: { i: number; t: number }) => {
  const v = Math.sin(t * 13 + i * 2.7) + Math.sin(t * 7 + i * 1.3);
  return { lit: v > -0.4, hot: v > 1.1, lick: v > 1.4 ? 1 : 0 };
};
