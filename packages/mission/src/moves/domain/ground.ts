// A turned phone moves the ground line: what stood on it moves too, never left buried.
export const followGround = ({ height, from, to }: { height: number; from: number; to: number }) =>
  height + to - from;

// A foe of a locked wave stays where the hero can reach it.
export const keptInLock = ({
  x,
  width,
  left,
  right,
}: {
  x: number;
  width: number;
  left: number;
  right: number;
}) => Math.max(left, Math.min(right - width, x));

// How long a foe of a locked wave may stay out of reach before the wave brings it back.
export const STRANDED = 2.5;

// Where the hero comes back after a death: the left of the stage, unless something is on its way
// there. `threats` is where each foe is and how far it gets before the safe time ends; none may
// get to the hero by then, with room left to move. When no spot is that clear, the clearest one.
const LANDING = { step: 8, room: 24 } as const;
export const landingOf = ({
  left,
  right,
  threats,
}: {
  left: number;
  right: number;
  threats: readonly { readonly x: number; readonly reach: number }[];
}) => {
  const room = (x: number) => Math.min(...threats.map((t) => Math.abs(t.x - x) - t.reach));
  const count = Math.max(0, Math.floor((right - left) / LANDING.step)) + 1;
  const spots = Array.from({ length: count }, (_, i) => left + i * LANDING.step);
  return (
    spots.find((x) => room(x) >= LANDING.room) ??
    spots.reduce((best, x) => (room(x) > room(best) ? x : best), left)
  );
};
