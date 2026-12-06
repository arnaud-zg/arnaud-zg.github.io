// The mission's music, apart from the speakers. The songs play in C major (C, G, Am, F), so
// every sound that carries a pitch stays in that key.

// A chain of kills climbs the C major pentatonic, so a good run sings its way up; past two
// octaves it stays at the top.
const PENTATONIC = [0, 2, 4, 7, 9] as const;
export const chainNote = (chain: number, base = 72) => {
  const n = Math.min(10, Math.max(0, chain - 1));
  return base + Math.floor(n / 5) * 12 + (PENTATONIC.at(n % 5) ?? 0);
};
