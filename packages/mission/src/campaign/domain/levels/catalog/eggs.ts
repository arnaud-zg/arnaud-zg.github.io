// The easter eggs, as data (docs/easter-eggs.md): twenty-two secrets for engineers, each an
// allusion in our own words, notes and pixels. No quote, no sprite, no sound from elsewhere; the
// banned list at the end holds the famous lines none may carry, and a test runs every string
// against it. None punishes: an egg gives points, a laugh or a shortcut, or nothing at all.
// The cabinet reports what happened (`fire`) and plays what comes back; every rule about what
// fires, once a run or again, five seconds apart, on this map or any, lives here.
import type { Mechanic } from "../../../../combat/domain/bosses.ts";
import type { ColleagueId } from "./colleagues.ts";

export type MapId = "greenfield" | "ship-it" | "deep-dive";
export type Screen = "page" | "title" | "pause" | "fight"; // where a code is typed
export type Code = "konami" | "cheat" | "force"; // the codes the cabinet reads (input/domain/code.ts, moves/domain/combos.ts)
// A thing done, counted over the run: the Nth time it happens is a trigger.
export type Deed =
  "paused" | "zombie" | "duck" | "shield" | "secret" | "spotted" | "mate" | "score";
export type Stencil = "SUDO" | "CAKE" | "TAR"; // painted on a crate instead of its weapon's letter

export type Trigger =
  | { readonly kind: "code"; readonly code: Code; readonly screen: Screen }
  // Dropped through a ledge between `from` and `to`, into a room `height` tall under it.
  | {
      readonly kind: "place";
      readonly map: MapId;
      readonly how: "drop";
      readonly from: number;
      readonly to: number;
      readonly height: number;
    }
  // Done `n` times or more (once, unless said); `endsIn`: the count's last digits read one of these.
  | {
      readonly kind: "count";
      readonly what: Deed;
      readonly n?: number;
      readonly endsIn?: readonly string[];
    }
  // The clock at one of these minutes ("*:42" is every hour), or this weekday from this hour on.
  | {
      readonly kind: "time";
      readonly at?: readonly string[];
      readonly weekday?: number;
      readonly fromHour?: number;
    }
  // A boss of this mechanic in its last phase, or under this share of its health.
  | {
      readonly kind: "boss";
      readonly mechanic: Mechanic["kind"];
      readonly phase?: "last";
      readonly below?: number;
    }
  | { readonly kind: "crate"; readonly stencil: Stencil }
  | { readonly kind: "colleague"; readonly id: ColleagueId; readonly deed: "guarded" };

// What the cabinet reports, one call per trigger point, with where it happened when it has a place.
type Fact =
  | { readonly kind: "code"; readonly code: Code; readonly screen: Screen }
  | { readonly kind: "place"; readonly map: string; readonly how: "drop"; readonly x: number }
  | { readonly kind: "count"; readonly what: Deed; readonly n: number }
  | { readonly kind: "time"; readonly date: Date }
  | {
      readonly kind: "boss";
      readonly mechanic: Mechanic["kind"];
      readonly phase: number;
      readonly phases: number;
      readonly ratio: number; // health left, 0 to 1
    }
  | { readonly kind: "crate"; readonly stencil: Stencil }
  | { readonly kind: "colleague"; readonly id: ColleagueId; readonly deed: "guarded" };
export type Event = Fact & { readonly at?: { readonly x: number; readonly y: number } };

export type ChimeId = "secret" | "sting" | "coin" | "undead" | "monolith"; // ours, in webaudio.sound.ts
export type EffectId =
  | "start" // the code's rhythm in the hand
  | "solve" // the board the duck hit counts as solved
  | "sudo" // a root token, spent on the boss (combat/domain/bosses.ts, SUDO)
  | "rmrf" // a terminal line types, asks y/N, and the ground vanishes left to right, then comes back
  | "room" // a hidden room with a crate
  | "repay" // one debt repaid
  | "cheat" // gold eyes, ammo that never runs out, the top tier, the rank reads CHEATED, for one map
  | "exclaim" // a mark over the one who saw you first
  | "shift"; // office hours and the night shift swap rosters
export type Drop = "life" | "bombs" | "pickups"; // pickups: three at once
// Everything a payoff may be. Nothing here takes: no field can cost a life, a weapon or a point.
export type Payoff = {
  readonly label?: string; // on the HUD for two seconds (arcade/domain/hud.ts); on the title, its note
  readonly labelAfter?: number; // seconds the label waits, for an effect that plays first
  readonly chime?: ChimeId;
  readonly effect?: EffectId;
  readonly drop?: Drop;
  readonly points?: number;
  readonly review?: string; // a line at the debrief
};

export type EggId =
  | "konami"
  | "leet"
  | "answer"
  | "coffee"
  | "kill9"
  | "force"
  | "duck"
  | "sudo"
  | "rmrf"
  | "machine"
  | "room404"
  | "chime"
  | "blame"
  | "cheat"
  | "spotted"
  | "monolith"
  | "alone"
  | "cake"
  | "nice"
  | "night"
  | "tar"
  | "friday";
export type Egg = {
  readonly id: EggId;
  readonly trigger: Trigger;
  readonly payoff: Payoff;
  readonly where: MapId | "anywhere";
  readonly repeatable?: true; // else once a run
};

export const EGGS: readonly Egg[] = [
  // The code on the page starts the mission; the hand feels its rhythm.
  {
    id: "konami",
    trigger: { kind: "code", code: "konami", screen: "page" },
    payoff: { effect: "start" },
    where: "anywhere",
  },
  // The clock's minutes (levels/index.ts, MOMENTS) bring their map; the title says why, we chime.
  {
    id: "leet",
    trigger: { kind: "time", at: ["13:37", "04:04"] },
    payoff: { chime: "secret" },
    where: "anywhere",
  },
  {
    id: "answer",
    trigger: { kind: "time", at: ["*:42"] },
    payoff: { chime: "secret" },
    where: "anywhere",
  },
  // The pause menu's coin line: a coin drops, once.
  {
    id: "coffee",
    trigger: { kind: "count", what: "paused" },
    payoff: { chime: "coin" },
    where: "anywhere",
  },
  // A zombie process gets up again; only an explosion is a kill -9.
  {
    id: "kill9",
    trigger: { kind: "count", what: "zombie" },
    payoff: { chime: "undead" },
    where: "anywhere",
    repeatable: true,
  },
  // Guard, forward, forward, fire: the secret move found.
  {
    id: "force",
    trigger: { kind: "code", code: "force", screen: "fight" },
    payoff: { chime: "secret" },
    where: "anywhere",
  },
  // The duck, thrown at a whiteboard, solves it: rubber duck debugging.
  {
    id: "duck",
    trigger: { kind: "count", what: "duck" },
    payoff: { label: "RUBBER DUCK DEBUGGING: SOLVED", effect: "solve", chime: "secret" },
    where: "anywhere",
  },
  // A crate stencilled SUDO hands a root token: spent on the Monolith, every seam counts in full.
  {
    id: "sudo",
    trigger: { kind: "crate", stencil: "SUDO" },
    payoff: { label: "SUDO: ROOT WHEN THE SEAMS SHOW", effect: "sudo", chime: "secret" },
    where: "ship-it",
  },
  // The Monolith's last phase: a terminal line types the unthinkable, asks, and the ground goes.
  {
    id: "rmrf",
    trigger: { kind: "boss", mechanic: "strangler", phase: "last" },
    payoff: { label: "RM -RF /: RESTORED FROM BACKUP", labelAfter: 4.4, effect: "rmrf" },
    where: "ship-it",
  },
  // Assist's shield takes the hit and says the oldest excuse.
  {
    id: "machine",
    trigger: { kind: "count", what: "shield" },
    payoff: { label: "WORKS ON MY MACHINE" },
    where: "anywhere",
    repeatable: true,
  },
  // Drop through the marked plank of the first pier: a room that does not exist, with a crate in it.
  {
    id: "room404",
    trigger: { kind: "place", map: "deep-dive", how: "drop", from: 300, to: 370, height: 20 },
    payoff: { label: "ROOM NOT FOUND", effect: "room", chime: "secret" },
    where: "deep-dive",
  },
  // Any secret found rings our four notes, over the map's chord, unless it brought its own.
  {
    id: "chime",
    trigger: { kind: "count", what: "secret" },
    payoff: { chime: "secret" },
    where: "anywhere",
    repeatable: true,
  },
  // A nit guarded: the blame lands where it belongs, and one debt is repaid.
  {
    id: "blame",
    trigger: { kind: "colleague", id: "nitpicker", deed: "guarded" },
    payoff: { label: "GIT BLAME SAYS: YOU. RESOLVED.", effect: "repay" },
    where: "anywhere",
  },
  // The old cheat, typed on the title: root for one map, and the rank knows.
  {
    id: "cheat",
    trigger: { kind: "code", code: "cheat", screen: "title" },
    payoff: { label: "ROOT FOR ONE MAP. THE RANK WILL KNOW.", effect: "cheat", chime: "secret" },
    where: "anywhere",
  },
  // A foe takes aim at a hero looking the other way: a mark over its head and a two-note sting.
  {
    id: "spotted",
    trigger: { kind: "count", what: "spotted" },
    payoff: { chime: "sting", effect: "exclaim" },
    where: "anywhere",
    repeatable: true,
  },
  // The Monolith, nearly gone, speaks.
  {
    id: "monolith",
    trigger: { kind: "boss", mechanic: "strangler", below: 0.1 },
    payoff: { label: "I'M SORRY DEV, I'M AFRAID I CAN'T MERGE THAT", chime: "monolith" },
    where: "ship-it",
  },
  // The first teammate freed on a run hands over the bombs, and a word.
  {
    id: "alone",
    trigger: { kind: "count", what: "mate", n: 1 },
    payoff: { label: "IT'S DANGEROUS TO SHIP ALONE. TAKE THIS." },
    where: "anywhere",
  },
  // A crate stencilled CAKE, the last crate before a boss, once a run: a life, and the truth.
  {
    id: "cake",
    trigger: { kind: "crate", stencil: "CAKE" },
    payoff: { label: "THE CAKE IS NOT A LIE", drop: "life" },
    where: "anywhere",
  },
  // A map's score ends in the right digits: the debrief says so, and pays.
  {
    id: "nice",
    trigger: { kind: "count", what: "score", endsIn: ["1337", "404", "42"] },
    payoff: { review: "NICE: +1337", points: 1337 },
    where: "anywhere",
  },
  // The code again, while paused: office hours and the night shift trade rosters.
  {
    id: "night",
    trigger: { kind: "code", code: "konami", screen: "pause" },
    payoff: { label: "SHIFT SWAPPED", effect: "shift", chime: "secret" },
    where: "anywhere",
    repeatable: true,
  },
  // A crate stencilled TAR extracts three pickups at once: nobody remembers the flags.
  {
    id: "tar",
    trigger: { kind: "crate", stencil: "TAR" },
    payoff: { label: "TAR -XZVF: THREE AT ONCE", drop: "pickups", chime: "secret" },
    where: "anywhere",
  },
  // The real clock says Friday, late: the title has one note, and nothing else happens.
  {
    id: "friday",
    trigger: { kind: "time", weekday: 5, fromHour: 16 },
    payoff: { label: "DEPLOYING ON A FRIDAY? BRAVE." },
    where: "anywhere",
  },
];

// Words beside the catalog's: the sudo window opening, and the rank a cheat earns.
export const WORDS = {
  rootOpen: "ROOT: EVERY SEAM COUNTS",
  cheated: "CHEATED",
} as const;

// ── The decision ───────────────────────────────────────────────────────────────────────────────
export const GAP = 5; // seconds: two eggs never fire closer than this (easter-eggs.md, rule 3)
export type State = {
  readonly fired: readonly EggId[]; // this run
  readonly lastAt: number; // game seconds the last egg fired at
  readonly map: string; // the map playing
};
export const FRESH: State = { fired: [], lastAt: -Infinity, map: "" };

const pad = (n: number) => String(n).padStart(2, "0");
const minuteOf = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

const matches = (t: Trigger, e: Event): boolean => {
  switch (t.kind) {
    case "code":
      return e.kind === "code" && t.code === e.code && t.screen === e.screen;
    case "place":
      return e.kind === "place" && t.map === e.map && e.x >= t.from && e.x <= t.to;
    case "count":
      return (
        e.kind === "count" &&
        t.what === e.what &&
        e.n >= (t.n ?? 1) &&
        (t.endsIn?.some((digits) => String(e.n).endsWith(digits)) ?? true)
      );
    case "time": {
      if (e.kind !== "time") return false;
      const hm = minuteOf(e.date);
      return (
        (t.at?.some((at) => at === hm || at === `*:${hm.slice(3)}`) ?? true) &&
        (t.weekday === undefined || e.date.getDay() === t.weekday) &&
        (t.fromHour === undefined || e.date.getHours() >= t.fromHour)
      );
    }
    case "boss":
      return (
        e.kind === "boss" &&
        t.mechanic === e.mechanic &&
        (t.phase !== "last" || e.phase >= e.phases) &&
        (t.below === undefined || e.ratio < t.below)
      );
    case "crate":
      return e.kind === "crate" && t.stencil === e.stencil;
    case "colleague":
      return e.kind === "colleague" && t.id === e.id;
  }
};

// What an event fires, and the state after: nothing within GAP seconds of the last egg; an egg
// once a run unless repeatable; an egg of one map only there. Any secret found brings the chime
// along, unless it has a chime of its own. An egg that puts something on the stage starts the
// gap; a chime alone does not, so the coin at the pause never blocks the code typed there.
const shows = ({ payoff: p }: Egg) =>
  p.label !== undefined ||
  p.effect !== undefined ||
  p.drop !== undefined ||
  p.review !== undefined ||
  p.points !== undefined;
export const eggsFiredBy = (
  state: State,
  event: Event,
  now: number,
): { readonly state: State; readonly eggs: readonly Egg[] } => {
  if (now - state.lastAt < GAP) return { state, eggs: [] };
  const may = (egg: Egg) =>
    (egg.repeatable === true || !state.fired.includes(egg.id)) &&
    (egg.where === "anywhere" || egg.where === state.map);
  const found = EGGS.filter((egg) => may(egg) && matches(egg.trigger, event));
  const secret: Event = { kind: "count", what: "secret", n: 1 };
  const rings = found.some((egg) => egg.payoff.chime === undefined)
    ? EGGS.filter((egg) => may(egg) && !found.includes(egg) && matches(egg.trigger, secret))
    : [];
  const eggs = [...found, ...rings];
  if (eggs.length === 0) return { state, eggs };
  return {
    state: {
      ...state,
      fired: [...state.fired, ...eggs.map((egg) => egg.id)],
      lastAt: eggs.some(shows) ? now : state.lastAt,
    },
    eggs,
  };
};

// ── The crate roll: which crate wears a stencil ────────────────────────────────────────────────
// The tiers are the ladder's (director/domain/difficulty.ts), named here as words: the campaign
// does not read the director.
export const STENCIL = {
  sudoTiers: ["staff", "principal"], // SUDO: the first parachute of a map, at these tiers
  tarOdds: 0.25, // TAR: a crate on the ground, at this chance
} as const;
export const stencilOf = ({
  map,
  x,
  lastX,
  chute,
  chutes,
  tier,
  roll,
  fired,
  given,
}: {
  map: string;
  x: number; // the crate's, in map units
  lastX: number; // the map's last crate on the ground: the breather's
  chute: boolean;
  chutes: number; // parachutes already dropped on this map
  tier: string; // the ladder's tier
  roll: number; // 0 to 1
  fired: readonly EggId[];
  given: readonly Stencil[]; // stencils painted this run, on crates opened or not
}): Stencil | undefined => {
  const open = (id: EggId, stencil: Stencil) => {
    const egg = EGGS.find((e) => e.id === id);
    return (
      egg !== undefined &&
      !fired.includes(id) &&
      !given.includes(stencil) &&
      (egg.where === "anywhere" || egg.where === map)
    );
  };
  const tiers: readonly string[] = STENCIL.sudoTiers;
  if (chute && chutes === 0 && tiers.includes(tier) && open("sudo", "SUDO")) return "SUDO";
  if (!chute && x === lastX && open("cake", "CAKE")) return "CAKE";
  if (!chute && roll < STENCIL.tarOdds && open("tar", "TAR")) return "TAR";
  return undefined;
};

// ── The banned text: famous lines and names no string of ours may carry ────────────────────────
// Matched after normalising both sides: upper case, apostrophes dropped, other punctuation a space.
export const BANNED: readonly string[] = [
  "THE CAKE IS A LIE",
  "DANGEROUS TO GO ALONE",
  "I'M SORRY DAVE",
  "I CAN'T DO THAT",
  "ALL YOUR BASE",
  "FINISH HIM",
  "HADOUKEN",
  "DO A BARREL ROLL",
  "WOULD YOU KINDLY",
  "WAR NEVER CHANGES",
  "ANOTHER CASTLE",
  "GET OVER HERE",
  "IT'S-A ME",
  "HEY! LISTEN",
  "OBJECTION!",
  "A WINNER IS YOU",
  "PREPARE TO DIE",
  "GOTTA CATCH 'EM ALL",
  "STAY AWHILE AND LISTEN",
  "PRAISE THE SUN",
  "KEPT YOU WAITING",
  "A MAN CHOOSES",
  "ONE DOES NOT SIMPLY",
  "I AM ERROR",
  "SNAKE? SNAKE!",
  "MARIO",
  "LUIGI",
  "ZELDA",
  "HYRULE",
  "GLADOS",
  "APERTURE SCIENCE",
  "HAL 9000",
  "METAL GEAR",
  "SOLID SNAKE",
  "PAC-MAN",
  "SONIC THE HEDGEHOG",
  "PIKACHU",
  "POKEMON",
  "TETRIS",
  "DOOMGUY",
  "MASTER CHIEF",
  "KONAMI",
  "NINTENDO",
  "SEGA",
  "ATARI",
  "CAPCOM",
];
const normalise = (text: string) =>
  text
    .toUpperCase()
    .replace(/['’]/g, "")
    .replace(/[^A-Z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
// The banned line a text carries, or none.
export const bannedIn = (text: string) =>
  BANNED.find((line) => normalise(text).includes(normalise(line)));

// Every string of the catalog, for the test that runs them against the list.
export const stringsOf = (): readonly string[] => [
  ...EGGS.flatMap((egg) => [egg.payoff.label, egg.payoff.review]).filter(
    (s): s is string => s !== undefined,
  ),
  ...Object.values(WORDS),
];
