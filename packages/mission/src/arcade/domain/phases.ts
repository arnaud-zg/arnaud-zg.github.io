// The screens of the mission, in the order a run meets them, and which of them can be paused.
export type Phase =
  | "boot"
  | "title"
  | "select"
  | "brief"
  | "play"
  | "warning"
  | "fall"
  | "continue"
  | "over"
  | "clear";

// The player asks with a key or the button; the page asks when it loses the player: a call, a
// tab left, a window behind another.
export type Asks = "player" | "page";

// The page pauses only where time costs something. The debrief waits by itself, and sharing a
// score leaves the tab from there: the player comes back to the debrief, not to a menu.
const COSTS: readonly Phase[] = ["brief", "play", "warning", "fall", "continue"];
export const pausable = ({ phase, by }: { phase: Phase; by: Asks }) =>
  COSTS.includes(phase) || (by === "player" && phase === "clear");
