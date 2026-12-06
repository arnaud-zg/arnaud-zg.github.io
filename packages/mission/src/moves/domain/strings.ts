// Close up, fire strings blows together, as in the brawlers: a jab, a second jab, then a
// launcher that throws the foe into the air. Waiting longer than the window starts again.
export const STRING = { window: 0.5 } as const; // seconds between two blows of one string

export type Blow = {
  readonly damage: number;
  readonly push: number; // stage pixels the foe is knocked back
  readonly lift: number; // upward speed given to the foe; 0 keeps it on its feet
  readonly recover: number; // seconds before the next blow
  readonly reach: number; // the slash's radius, as drawn
};
export const BLOWS: readonly [Blow, ...Blow[]] = [
  { damage: 3, push: 4, lift: 0, recover: 0.15, reach: 6 },
  { damage: 3, push: 4, lift: 0, recover: 0.15, reach: 7 },
  { damage: 5, push: 14, lift: 170, recover: 0.3, reach: 10 },
];

// Which blow of the string comes next: the one after the last, while the string is alive.
export const nextBlow = ({ last, since }: { last: number; since: number }) =>
  since <= STRING.window && last >= 0 ? (last + 1) % BLOWS.length : 0;
export const blowAt = (index: number): Blow => BLOWS.at(index) ?? BLOWS[0];

// Blows landed close together count up: the hit counter on the screen.
export const HITS = { window: 0.9 } as const;
export const hitsAfter = ({ hits, since }: { hits: number; since: number }) =>
  since <= HITS.window ? hits + 1 : 1;

// Fire while running, on the ground: a shoulder rush that carries through and knocks foes
// off their feet, as in the brawlers. Only a fresh press does it, never a held trigger.
export const RUSH = { time: 0.16, lift: 120, recover: 0.35 } as const;
export const rushes = ({
  running,
  ground,
  held,
}: {
  running: boolean;
  ground: boolean;
  held: boolean;
}) => running && ground && !held;

// A foe in the air can be hit again and pops back up, a little less each time, so a juggle
// always ends: after JUGGLE.most pops it just falls. A blow pops higher than a bullet.
export const JUGGLE = { blow: 130, shot: 60, fade: 0.75, most: 5 } as const;
export const popOf = ({ juggles, melee }: { juggles: number; melee: boolean }) =>
  juggles >= JUGGLE.most
    ? 0
    : Math.round((melee ? JUGGLE.blow : JUGGLE.shot) * JUGGLE.fade ** juggles);

// Guard pressed just before a shot lands, from the front: a parry, as in the monster fighters.
// The shot flies back, foes near stagger, and the hero earns energy for the risk.
export const PARRY = {
  window: 0.15,
  energy: 15,
  daze: 0.6,
  reach: 70,
  speed: 260,
  damage: 4,
} as const;
export const parries = ({ pressed, now }: { pressed: number; now: number }) =>
  now - pressed >= 0 && now - pressed <= PARRY.window;

// A press made a moment before the hero is ready waits for it instead of being lost, so a
// string of blows flows at the pace the player taps.
export const BUFFER = { window: 0.15 } as const;
export const waiting = ({ pressed, now }: { pressed: number; now: number }) =>
  now - pressed >= 0 && now - pressed <= BUFFER.window;
