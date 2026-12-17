// A map's song, apart from the speakers. Every map plays over the same four chords, C, G, Am
// and F, one a bar; each brings its own bass groove and its own two melodies, a verse and a
// chorus. The song grows with the fight: calm while exploring, drums when foes come, the chorus
// on a hot streak, everything and faster for the boss. Every note is ours: no borrowed tune.
export type Voice = "lead" | "echo" | "bass" | "arp" | "kick" | "snare" | "hat";
export type Hit = {
  readonly voice: Voice;
  readonly note: number; // MIDI; 0 for a drum
  readonly steps: number; // how many steps it rings
  readonly vol: number; // 0 to 1, the voice's own level scales it
};
export type Tune = {
  readonly step: number; // seconds an eighth note lasts
  readonly groove: readonly number[]; // 8 steps a bar: 1 root, 5 fifth, 8 octave, 0 rest
  readonly verse: readonly number[]; // 32 steps over the four chords, MIDI, 0 holds or rests
  readonly chorus: readonly number[]; // 32 steps, the lift
};

export const BAR = 8; // steps in a bar, one chord each
export const CYCLE = 32; // the four chords once
export const BOSS_TEMPO = 0.85; // the boss's bar: the same steps, each this much shorter
// Seconds a bar lasts: the level files time every spawn on it (campaign/domain/pacing.ts).
export const barOf = (tune: Tune, boss = false) => BAR * tune.step * (boss ? BOSS_TEMPO : 1);
// C, G, Am, F: root and chord tones, in the octave above middle C.
export const CHORDS = [
  { name: "C", root: 48, tones: [60, 64, 67] },
  { name: "G", root: 43, tones: [55, 59, 62] },
  { name: "Am", root: 45, tones: [57, 60, 64] },
  { name: "F", root: 41, tones: [53, 57, 60] },
] as const;

// How hot the fight is: the song adds a layer at each level.
export type Heat = 0 | 1 | 2 | 3; // exploring, foes in sight, a hot streak, the boss
export const heatOf = ({ boss, foes, chain }: { boss: boolean; foes: number; chain: number }) =>
  boss ? 3 : chain >= 3 ? 2 : foes > 0 ? 1 : 0;

export const chordAt = (step: number) =>
  CHORDS[Math.floor((((step % CYCLE) + CYCLE) % CYCLE) / BAR)] ?? CHORDS[0];

// Which melody sings this cycle: none at rest every other time round, the verse in a fight with
// the chorus every second time, the chorus throughout a streak or the boss.
export const melodyOf = ({ step, heat }: { step: number; heat: Heat }) => {
  const round = Math.floor(step / CYCLE);
  if (heat === 0) return round % 2 ? "verse" : "none";
  if (heat === 1) return round % 2 ? "chorus" : "verse";
  return "chorus";
};

// How many steps a lead note rings: until the next note, at most three.
const ringOf = (line: readonly number[], i: number) => {
  let steps = 1;
  while (steps < 3 && !(line.at((i + steps) % line.length) ?? 0)) steps++;
  return steps;
};

const GROOVE = { 1: 0, 5: 7, 8: 12 } as const satisfies Record<number, number>;
const ARP = [0, 1, 2, 1] as const; // up and down the chord's three tones

export const hitsAt = ({ tune, step, heat }: { tune: Tune; step: number; heat: Heat }) => {
  const i = step % CYCLE;
  const bar = i % BAR;
  const chord = chordAt(step);
  const hits: Hit[] = [];
  const g = tune.groove.at(bar) ?? 0;
  const shift = g === 1 || g === 5 || g === 8 ? GROOVE[g] : undefined;
  if (shift !== undefined && (heat > 0 || bar % 4 === 0))
    hits.push({ voice: "bass", note: chord.root + shift, steps: 1, vol: 1 });
  const melody = melodyOf({ step, heat });
  const line = melody === "chorus" ? tune.chorus : tune.verse;
  const note = melody === "none" ? 0 : (line.at(i) ?? 0);
  if (note) {
    const steps = ringOf(line, i);
    const up = heat === 3 ? 12 : 0;
    hits.push({ voice: "lead", note: note + up, steps, vol: heat === 0 ? 0.7 : 1 });
    if (heat >= 2) hits.push({ voice: "echo", note: note + up - 12, steps, vol: 0.5 });
  }
  const tone = chord.tones.at(ARP.at(bar % 4) ?? 0) ?? chord.tones[0];
  if (heat === 0 ? bar % 2 === 0 : true)
    hits.push({ voice: "arp", note: tone + (heat >= 2 ? 12 : 0), steps: 1, vol: heat ? 1 : 0.6 });
  if (heat === 0) return hits;
  const fill = heat >= 2 ? i >= CYCLE - 4 : i >= CYCLE - 2;
  if (bar % 4 === 0 || (heat >= 2 && bar === 3))
    hits.push({ voice: "kick", note: 0, steps: 1, vol: 1 });
  if (fill) hits.push({ voice: "snare", note: 0, steps: 1, vol: 0.5 + (i % 4) * 0.15 });
  else if (bar % 4 === 2) hits.push({ voice: "snare", note: 0, steps: 1, vol: 1 });
  hits.push({ voice: "hat", note: 0, steps: 1, vol: bar % 2 ? 1 : 0.55 });
  return hits;
};

// A chain of kills climbs the C major pentatonic, so a good run sings its way up; past two
// octaves it stays at the top.
const PENTATONIC = [0, 2, 4, 7, 9] as const;
export const chainNote = (chain: number, base = 72) => {
  const n = Math.min(10, Math.max(0, chain - 1));
  return base + Math.floor(n / 5) * 12 + (PENTATONIC.at(n % 5) ?? 0);
};
