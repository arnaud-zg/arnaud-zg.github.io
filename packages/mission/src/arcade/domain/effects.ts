// How the effects move and age, apart from the screen. Pixel art never fades through
// transparency: a speck steps down its own palette, shrinks, then blinks out.
export const FADE = { first: 0.45, second: 0.75, blink: 30 } as const; // shares of a life; blinks a second

export type Fade = {
  readonly steps: 0 | 1 | 2; // how many shades darker than its own colour
  readonly shrink: boolean; // a big speck drops to one pixel
  readonly shown: boolean; // false on the off beat of the last blinks
};

// `life` and `max` in seconds, `now` the game clock, so every speck blinks on the same beat.
export const fadeOf = ({ life, max, now }: { life: number; max: number; now: number }): Fade => {
  const age = max > 0 ? 1 - Math.max(0, life) / max : 1;
  const steps = age >= FADE.second ? 2 : age >= FADE.first ? 1 : 0;
  const shown = age < FADE.second || Math.floor(now * FADE.blink) % 2 === 0;
  return { steps, shrink: age >= 0.5, shown };
};
