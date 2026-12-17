// The footer's arcade hint hums a rhythm, and nothing says whose: ten pulses, as the code it
// winks at has ten keys. Four arrows up and down read short short, short short; the four across
// read short long short long; the two letters are two taps. Times in milliseconds.
export const PULSE = { short: 120, long: 240, gap: 80, rest: 600, cycles: 2 } as const;
export const RHYTHM = [
  "short",
  "short",
  "short",
  "short",
  "short",
  "long",
  "short",
  "long",
  "short",
  "short",
] as const;

// One pulse: when it lights, from the start of the hum, and for how long.
export type Pulse = { readonly at: number; readonly lit: number };

// The whole hum: the rhythm `cycles` times over with a rest between, then still.
export const pulsesOf = (cycles: number = PULSE.cycles): readonly Pulse[] => {
  const pulses: Pulse[] = [];
  let at = 0;
  for (let cycle = 0; cycle < cycles; cycle++) {
    if (cycle > 0) at += PULSE.rest;
    for (const beat of RHYTHM) {
      pulses.push({ at, lit: PULSE[beat] });
      at += PULSE[beat] + PULSE.gap;
    }
  }
  return pulses;
};
