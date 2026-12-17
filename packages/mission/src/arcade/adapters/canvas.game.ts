// The secret mission, loaded only once the Konami code is in (see trigger.ts). An arcade
// campaign over the dimmed page, drawn on a small canvas scaled up pixel for pixel.
//
// The run: a power-on badge, the title, character select, then the three maps of levels/, one per
// chapter of the career, in the order the clock draws (see orderMaps). Finishing one, at any
// rank, unlocks the next; all three earn a congratulation. Each map has its briefing,
// checkpoints, mid-boss and boss; its crates hold the chapter's skills and unlock its weapons.
// One hit and you are down; three lives, then a continue. The difficulty follows the player
// (rules.ts), never the score. Every message stops the game until Space carries on.
// Reduced motion plays too, with the shake, the weather, the afterimages and the flashes off
// (settings.ts); the pause menu holds every switch.
import type { Stencil } from "../../campaign/domain/levels/catalog/eggs.ts";
import type { FoeLook, Shift, Trait } from "../../campaign/domain/levels/catalog/foes.ts";
import type { PropId } from "../../campaign/domain/levels/catalog/items.ts";
import type { Chapter, Pickup } from "../../campaign/domain/loadout.ts";
import type { Attack, FoeKind, MapEvent, MissionMap, Spawn } from "../../campaign/domain/map.ts";
import type { Answer, Perk } from "../../challenge/domain/exercise.ts";
import type { Loop } from "../../challenge/domain/loop.ts";
import type { Mechanic as BossMechanic } from "../../combat/domain/bosses.ts";
import type { ReviewId, ReviewRow } from "../../combat/domain/score.ts";
import type { WeaponId } from "../../combat/domain/weapons.ts";
import type { Hand, Loot } from "../../director/domain/difficulty.ts";
import type { Deck, Key, Thumb, ThumbResult } from "../../input/domain/controls.ts";
import type { Move } from "../../moves/domain/combos.ts";
import type { Hints } from "../domain/hints.ts";
import type { Hud, Line } from "../domain/hud.ts";
import type { MissionData } from "../domain/mission.ts";
import type { Asks, Phase } from "../domain/phases.ts";
import type { Settings, Row as Switch } from "../domain/settings.ts";
import type { Arena, Mechanic, Target } from "./canvas.bosses.ts";
import type { EndWords } from "./dom.buttons.ts";
import type { Played } from "./web.share.ts";
import { COLLEAGUES } from "../../campaign/domain/levels/catalog/colleagues.ts";
import { WORDS } from "../../campaign/domain/levels/catalog/eggs.ts";
import { EXERCISES } from "../../campaign/domain/levels/catalog/exercises.ts";
import { FOES, ROSTERS } from "../../campaign/domain/levels/catalog/foes.ts";
import { HAPTICS } from "../../campaign/domain/levels/catalog/haptics.ts";
import { INCIDENTS, SPAM } from "../../campaign/domain/levels/catalog/incidents.ts";
import { BUZZ, PROPS } from "../../campaign/domain/levels/catalog/items.ts";
import { LOOP_STAGES, TESTS_SKIPPED } from "../../campaign/domain/levels/catalog/loops.ts";
import { loreOf } from "../../campaign/domain/levels/catalog/lore.ts";
import { POINTS, TALLY } from "../../campaign/domain/levels/catalog/points.ts";
import { REVIEW } from "../../campaign/domain/levels/catalog/review.ts";
import { MAPS, MOMENTS, ODDS } from "../../campaign/domain/levels/index.ts";
import { orderMaps, pickMap } from "../../campaign/domain/map.ts";
import { beatsOf, restOf, spawnTimesOf } from "../../campaign/domain/pacing.ts";
import { resultOf } from "../../challenge/domain/exercise.ts";
import { Ledger } from "../../challenge/domain/ledger.ts";
import { faster, shotOf, skipTests, stageOf } from "../../challenge/domain/loop.ts";
import { falls, healthAfter } from "../../combat/domain/bosses.ts";
import {
  bonusOf,
  CHAIN,
  chainAfter,
  multiplierOf,
  rankOf,
  reviewOf,
} from "../../combat/domain/score.ts";
import { weaponOf, WEAPONS } from "../../combat/domain/weapons.ts";
import {
  crateOf,
  distanceFromPar,
  handOf,
  START,
  tierOf,
  trimWave,
} from "../../director/domain/difficulty.ts";
import {
  afterDeath,
  floorOf,
  HEAT,
  heatToward,
  mercyOf,
  nextAttack,
  spotOf,
  Spots,
  toughen,
  Tracker,
  tuningOf,
} from "../../director/domain/director.ts";
import {
  deckOf,
  keyOf,
  nameOf,
  playable,
  scaleOf,
  stripOf,
  thumbOf,
} from "../../input/domain/controls.ts";
import { Combos, ENERGY, inputOf, MOVES } from "../../moves/domain/combos.ts";
import { followGround, keptInLock, landingOf, STRANDED } from "../../moves/domain/ground.ts";
import { HITSTOP, JUMP, Jumper, pullToward, sideOf, stopFor } from "../../moves/domain/motion.ts";
import {
  blowAt,
  hitsAfter,
  nextBlow,
  parries,
  PARRY,
  popOf,
  RUSH,
  rushes,
  waiting,
} from "../../moves/domain/strings.ts";
import { barOf, heatOf } from "../../music/domain/song.ts";
import { fadeOf, flakesOf, GHOST, ghostOf, landed, poseOf, sprayAngle } from "../domain/effects.ts";
import { beatOf, FINALE, flameOf, outlineOf, spiralAt } from "../domain/finale.ts";
import { cue, LESSONS, settle, HINTS as UNTAUGHT } from "../domain/hints.ts";
import {
  CAP,
  feed,
  frameOf,
  HEAD,
  linesOf,
  litOf,
  mark,
  ROW,
  stripFor,
  titlePiecesOf,
  valuesOf,
  widthOfLine,
} from "../domain/hud.ts";
import {
  clipLine,
  column,
  columnsFor,
  fitText,
  flowOf,
  heightOf,
  keepRows,
  lineStep,
  pagesOf,
  zonesOf,
} from "../domain/layout.ts";
import { pausable } from "../domain/phases.ts";
import { effectsOf, firesAlone, toggle } from "../domain/settings.ts";
import { drawBehindTitle } from "./canvas.attract.ts";
import { mechanicOf } from "./canvas.bosses.ts";
import { Colleagues } from "./canvas.colleagues.ts";
import * as art from "./canvas.draw.ts";
import { Eggs } from "./canvas.eggs.ts";
import { Whiteboard } from "./canvas.exercise.ts";
import { drawPlaced } from "./canvas.layout.ts";
import { Menu } from "./canvas.menu.ts";
import { darker, GOLD, HERO, INK, paper, sprites, TERM } from "./canvas.sprites.ts";
import { Perf } from "./console.perf.ts";
import { ICONS, paintEndButton } from "./dom.buttons.ts";
import { closestTo } from "./dom.target.ts";
import { themeOf } from "./dom.theme.ts";
import css from "./mission.css?inline";
import {
  drawText,
  fitScale,
  GLYPH_H,
  glyphSvg,
  glyphWords,
  textWidth,
  wrap,
} from "./pixel.font.ts";
import { saveStoreOf } from "./storage.save.ts";
import { settingsStoreOf } from "./storage.settings.ts";
import { hapticsOf } from "./vibrate.haptics.ts";
import { fill, messageRun, scoreCard, shareRun, toastOf } from "./web.share.ts";
import { Sound } from "./webaudio.sound.ts";

type Pt = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };
type Foe = {
  kind: FoeKind;
  x: number;
  y: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  t: number;
  flash: number;
  facing: 1 | -1;
  state: "walk" | "aim" | "fall";
  timer: number;
  ground: boolean;
  lock: number;
  hopped: boolean;
  away: number; // seconds out of the hero's reach, in a locked wave
  look: FoeLook; // dressed for office hours or the night shift (catalog/foes.ts, ROSTERS)
  trait: Trait;
  revived: boolean;
  dazed: number; // seconds left standing still: a rubber duck, a force push
  lifted: boolean; // thrown into the air by a launcher, helpless until it lands
  juggles: number; // how many times it was popped back up before landing
  named: boolean; // the first of its kind on this map: its name rides above it for a moment
};
type Hero = {
  x: number;
  feet: number;
  vy: number;
  ground: boolean;
  facing: 1 | -1;
  angle: number;
  crouch: boolean;
  moving: boolean;
  weapon: WeaponId;
  ammo: number;
  bombs: number;
  cooldown: number;
  recoil: number;
  flash: number;
  slash: number;
  reach: number; // the slash's radius, bigger for the last blow of a string
  inv: number;
  dead: number;
  dash: number; // seconds of a dash left
  roll: number; // seconds of a dodge roll left
  rollDir: 1 | -1;
  guard: boolean;
  running: boolean;
  dashed: Set<object>;
  jumped: number; // when the hero last left the ground on a jump, game seconds
  landedAt: number; // when the hero last landed
  impact: number; // how fast the hero was falling then
};
type Shot = {
  kind: "shot" | "pellet" | "rocket" | "flame" | "bomb" | "wave" | "prop";
  prop?: PropId; // what was thrown
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  life: number;
  hits: Set<object>;
  bounces: number;
};
type Hostile = {
  kind: "bullet" | "brick" | "shell" | "bomb" | "nit" | "invite";
  text?: string; // a nit's words
  x: number;
  y: number;
  vx: number;
  vy: number;
  grav: number;
};
type Part = Pt & {
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  grav: number;
};
type Boom = Pt & {
  r: number;
  t: number;
  dur: number;
  lobes: { dx: number; dy: number; r: number }[];
};
// An event says something happened (gold, rust); ambient words (scores, names) stay in the background.
type Note = Pt & { text: string; t: number; color: string; ambient?: boolean };
const NOTES = { events: 3, ambient: 2 } as const; // at most this many at once: the newest win
type Banner = { title: string; big?: boolean; t: number; dur: number };
type Crate = {
  p: Pickup | undefined;
  weapon: WeaponId;
  holds: Loot; // what the ladder put in it, beside the skill
  stencil?: Stencil; // an egg's tag (catalog/eggs.ts)
  x: number;
  y: number;
  seed: number;
  floor: number;
}; // floor < 0: still falling
type Item = {
  kind: Loot; // "nothing": the skill alone
  p?: Pickup;
  weapon?: WeaponId;
  x: number;
  y: number;
  vy: number;
  t: number;
  floor: number;
};
type Mate = { x: number; feet: number; state: "bound" | "free"; t: number; gift: "bombs" | "life" };
type Turret = {
  x: number;
  hp: number;
  t: number;
  next: number;
  telegraph: number;
  mode: "shell" | "burst";
  burst: number;
  flash: number;
  lock: number;
  max: number;
};
type Boss = {
  x: number;
  hop: number;
  vy: number;
  hp: number;
  phase: number;
  state: "drop" | "idle" | "roar" | Attack;
  t: number;
  flash: number;
  count: number;
  crateGiven: boolean;
  max: number; // its health at the start, set by the heat it met
  last: Attack | undefined;
};
type Sweep = { y: number; charge: number; fire: number; t: number };
type Wave = { x: number; speed: number };
type Cube = Pt & { vx: number; vy: number; color: string; label?: string }; // label: an extracted service
type Alert = { side: 1 | -1; t: number }; // a foe coming in from off screen
type Board = { x: number; id: keyof typeof EXERCISES; used: boolean; kiosk?: boolean }; // a kiosk opens only while degraded
type LoopZone = { from: number; to: number; loop: Loop; entered: boolean; done: boolean };
// A debrief line, shown once `revealed` passes `step`; `rank` says how soon it goes when the
// end screen is short of room (0 never does).
type Row = { height: number; step: number; draw: (y: number) => void; rank?: number };
type Queued = {
  at: number;
  spawn?: FoeKind;
  from?: "right" | "left";
  lock: number;
  chute?: boolean;
  extra?: boolean;
};

const GROUND = 24; // the ground strip, in stage pixels
const SPEED = 74;
const GRAVITY = 560;
const BOSS = { w: 44, h: 48 };
const SELECT_TIME = 20;
const READ = 0.8; // a message can be dismissed after this long: it is never skipped by accident
const CHROME = ["#ffffff", "#e6ecf5", "#b8c4d6", "#8a98b0", "#5a6680", "#c9d4e6", "#ffffff"];
const STARS = { common: "★", special: "★★", rare: "★★★" };
const ENERGY_INK = "#3f9fd0"; // the energy on the hero's outline
const inkOf = ({ ink }: Line) => (ink === "shine" ? GOLD : INK[ink]); // the HUD's model names its inks
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (p: number) => 1 - (1 - p) ** 3;
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
// The visible area, not innerWidth: a page wider than the phone widens the window past the screen.
const visibleArea = () => {
  const view = window.visualViewport;
  if (!view) return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  return { left: view.offsetLeft, top: view.offsetTop, width: view.width, height: view.height };
};
// The boss's finale starts so that its implosion ends as the boss bursts, 1.5 s into its fall.
const VORTEX_AT = 1.5 - FINALE.pull - FINALE.feed - FINALE.implode;
const RING = { time: 0.5, reach: 120 } as const;
const touch = () => matchMedia("(pointer: coarse)").matches;
const flag = (name: string) => new URLSearchParams(location.search).has(name); // ?name, for testers

let open = false;
export const start = (data: MissionData, began: "code" | "button" = "code") => {
  if (open) return;
  open = true;
  const now = new Date();
  new Mission(
    data,
    orderMaps(MAPS, ODDS, MOMENTS, now),
    pickMap(MAPS, ODDS, MOMENTS, now).note,
    () => (open = false),
    began,
  );
};

// The hint a boss opens with: how it really falls.
const HINTS = {
  strangler: "hintStrangler",
  prune: "hintPrune",
  gc: "hintGc",
} as const satisfies { [K in BossMechanic["kind"]]: keyof MissionData["labels"] };

const REVIEW_LABELS = {
  coverage: "reviewCoverage",
  incidents: "reviewIncidents",
  leadTime: "reviewLeadTime",
  knowledge: "reviewKnowledge",
  quality: "reviewQuality",
  combo: "reviewCombo",
  interest: "reviewInterest",
} as const satisfies { [K in ReviewId]: keyof MissionData["labels"] };

class Mission {
  private readonly L: MissionData["labels"];
  private readonly root = document.createElement("div");
  private readonly canvas = document.createElement("canvas");
  private readonly ctx: CanvasRenderingContext2D;
  private readonly live = document.createElement("p");
  private readonly end = document.createElement("div");
  private readonly pad = document.createElement("div");
  private readonly card = document.createElement("div");
  private readonly toast = document.createElement("p");
  private readonly mute = document.createElement("button");
  private readonly playBtn = document.createElement("button");
  private readonly pauseBtn = document.createElement("button");
  private readonly sp = sprites();
  private readonly sound = new Sound();
  private readonly before =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  private readonly listening = new AbortController(); // every listener the mission adds, gone on close
  private readonly inerted: Element[] = [];
  private readonly overflow = document.documentElement.style.overflow;
  private readonly off: (() => void)[] = [];
  private readonly started = new Date();
  private groundImg = document.createElement("canvas");
  private raf = 0;
  private last = 0;
  private said = 0;
  private toasted = 0;

  // The stage: S screen pixels per stage pixel, W × H stage pixels.
  private S = 3;
  private deck: Deck = deckOf(1, 1, false); // where the touch controls sit, off the stage
  private W = 320;
  private H = 200;
  private get gy() {
    return this.H - GROUND;
  }

  // The campaign
  private map: MissionMap;
  private stage = 0;
  private played: Played[] = [];
  private picked = false; // the engineer is chosen once a run
  private phase: Phase = "boot";
  private pt = 0;
  private t = 0;
  private paused = false;
  private reading = 0; // > 0: a message is up and the game waits; seconds it has been up
  private failed = false;
  private held = new Set<Key>();
  private keysUsed = new Set<Key>(); // on a keyboard: the strip of keycaps shows as they are learnt
  private hudState: Hud = {}; // what the HUD has seen, for its model (arcade/domain/hud.ts)
  private shake = 0;
  // The level
  private camX = 0;
  private lockAt: number | undefined;
  private lockId = 0;
  private cleared = 0;
  private ev = 0;
  private queue: Queued[] = [];
  private crateIndex = 0;
  private crates: Crate[] = [];
  private items: Item[] = [];
  private mates: Mate[] = [];
  private foes: Foe[] = [];
  private shots: Shot[] = [];
  private hostiles: Hostile[] = [];
  private parts: Part[] = [];
  private rings: (Pt & { t: number })[] = []; // shockwaves, after the boss bursts
  private outlines = new WeakMap<HTMLCanvasElement, { x: number; y: number }[]>();
  private blow = { index: -1, at: -9 }; // the last blow of the string, and when
  private hits = { count: 0, at: -9 }; // blows landed close together
  // Where the hero was, a moment ago, on a dash or a roll: the afterimages.
  private trail: { x: number; y: number; at: number; flip: boolean; img: HTMLCanvasElement }[] = [];
  private tints = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>(); // silhouettes
  private booms: Boom[] = [];
  private notes: Note[] = [];
  private banners: Banner[] = [];
  private cubes: Cube[] = [];
  private waves: Wave[] = [];
  private alerts: Alert[] = [];
  private sweep: Sweep | undefined;
  private turret: Turret | undefined;
  private boss: Boss | undefined;
  // The hero and the run
  private hero = this.freshHero();
  private lives = 2;
  private continues = 0;
  private heat: number = HEAT.start;
  private tracker = new Tracker(); // what the player does, for the difficulty
  private hand: Hand = handOf(START, false); // what the ladder's tier hands out, read at checkpoints
  private shield = 0; // Assist: the next hit bounces off
  // Every switch a player sees, kept between visits; the pause menu is their one screen.
  private readonly store = settingsStoreOf({
    storage: () => localStorage,
    reduced: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  });
  private settings: Settings = this.store.read();
  private readonly saves = saveStoreOf({ storage: () => localStorage }); // best scores, maps cleared
  private readonly perf = flag("perf") ? new Perf() : undefined; // a tester reads the frame budget
  private aloneSince = 0; // the title was last touched then: left alone, it plays the attract run
  private readonly menu: Menu;
  private hints: Hints = UNTAUGHT; // the keys taught so far, and the one up (arcade/domain/hints.ts)
  private thumb: Thumb; // the one-thumb mode's one button, while pressed
  private readonly showTier = flag("tier"); // a tester reads the tier on the HUD; a player never does
  private countdown = 0;
  private score = 0;
  private kills = 0;
  private freed = 0;
  private seconds = 0;
  private got: Pickup[] = [];
  private here = {
    deaths: 0,
    fired: 0,
    landed: 0,
    freed: 0,
    seconds: 0,
    bestChain: 0,
    exercises: { asked: 0, solved: 0, points: 0 },
    from: 0, // the run's score as the map began
    beaten: false, // the map's best score fell to this run
  }; // this map's, for its rank, review and save
  private boards: Board[] = [];
  private whiteboard: Whiteboard | undefined; // an exercise is up: the fight waits
  private opened = 0; // whiteboards opened this run: only the first one explains the keys
  private crash: { id: keyof typeof INCIDENTS; t: number } | undefined; // production going down
  private degraded = false; // an incident left unfixed: the map plays broken
  private boostUntil = 0; // double points after a fix, until then
  private stutter = 0; // degraded: seconds since the last frame drawn
  private loopZone: LoopZone | undefined;
  private mechanic: Mechanic | undefined; // how the boss really falls (canvas.bosses.ts)
  private props: { id: PropId; x: number }[] = []; // lying on the ground, to grab
  private carried: PropId | undefined; // held over the head
  private carriedAt = 0;
  private caffeineUntil = 0;
  private debugUntil = 0; // a rubber duck heard it all: the boss's weak points show
  private readonly haptics = hapticsOf({ allowed: () => this.settings.haptics });
  // The easter eggs (canvas.eggs.ts): the cabinet reports each trigger and plays nothing itself.
  private readonly eggs = new Eggs({
    now: () => this.t,
    frame: () => ({ ctx: this.ctx, W: this.W, gy: this.gy, camX: this.camX }),
    map: () => this.map,
    hero: () => this.hero,
    boss: () => {
      const b = this.boss;
      return b && { phase: b.phase, ratio: b.hp / b.max, x: b.x, top: this.gy - BOSS.h - b.hop };
    },
    crates: () => this.crates,
    screen: () => (this.paused ? "pause" : this.phase === "title" ? "title" : undefined),
    waiting: () => this.menu.waiting,
    tier: () => this.hand.tier,
    sound: this.sound,
    say: (text) => this.say(text),
    buzz: () => this.haptics.buzz(HAPTICS.start), // ↑ ↑ ↓ ↓, in the hand
    points: (n) => (this.score += n),
    repay: () => this.ledger.repay({ amount: 1, stage: this.stage }),
    drop: (kind, at) => this.drop(kind, at),
    crate: (x) => this.placeCrate(x, this.gy - 10, false),
    solve: (x) => this.solveBoard(x),
    shift: () => (this.shift = this.shift === "light" ? "dark" : "light"),
  });
  private targetsNow: readonly Target[] = []; // the weak points a blow was just tested against
  // Light: office hours; dark: the night shift. Read once from the site, as the mission opens;
  // one egg swaps them.
  private shift: Shift;
  private introduced = new Set<string>(); // foe names already called out on this map
  private slowUntil = 0; // a nit landed: the hero walks slower until then
  private busyUntil = 0; // a meeting invite landed: no shooting until then
  private blasting = false; // an explosion is dealing its damage: kill -9 for the undead
  private readonly colleagues = new Colleagues({
    hero: () => ({ x: this.hero.x, alive: this.hero.dead <= 0 }),
    view: () => ({ camX: this.camX, W: this.W, gy: this.gy }),
    context: () => this.ledger.contextName() ?? this.L.it,
    inDebt: () => this.ledger.total() >= 2,
    review: (id) => this.openBoard({ x: this.hero.x, id, used: true }),
    reviewing: () => this.whiteboard !== undefined,
    nit: ({ x, y, text }) =>
      this.hostiles.push({ kind: "nit", x, y, vx: -95, vy: 0, grav: 0, text }),
    scope: (extra) => this.growScope(extra),
    say: (text) => this.say(text),
  });
  private ledger = new Ledger(); // the run's technical debt, carried from map to map
  private review: readonly ReviewRow[] = []; // the last cleared map's, with its bonus already in the score
  private chain = 0;
  private lastKill = -9;
  private energy = 50; // pays for the special moves
  private readonly combos = new Combos();
  private jumper = new Jumper();
  private stop = 0; // seconds of hit-stop left: the world holds still on a heavy blow
  private spots = new Spots(); // where the player has died on this map, for the help it gives
  private mercy = mercyOf(0); // what the next return brings
  private found = new Set<string>(); // the secret moves found this run, never told beforehand
  // The intro and the debrief
  private cursor = 0;
  private nope = 0;
  private chosen = -1;
  private stamps: Pt[] = [];
  private typed = 0;
  private revealed = 0;
  private endRoom = 0; // stage pixels the end buttons cover at the foot of the stage
  private briefPage = 0;
  private tooSmall = false; // a stage under the floor: the hero says sorry instead of playing

  constructor(
    private readonly data: MissionData,
    private readonly order: readonly MissionMap[],
    private readonly note: string | undefined,
    private readonly done: () => void,
    began: "code" | "button",
  ) {
    const first = order.at(0);
    if (!first) throw new Error("No mission map");
    this.map = first;
    this.L = data.labels;
    this.shift = themeOf(data.theme ?? { attribute: "theme", storageKey: "theme" }).read();
    this.ctx = paper(this.canvas);
    this.menu = new Menu({
      frame: () => ({ ctx: this.ctx, W: this.W, top: this.zones().bar.bottom, bottom: this.gy }),
      labels: this.L,
      touch,
      upright: () => this.H > this.W,
      settings: () => this.settings,
      change: (settings) => this.apply(settings),
      resume: () => this.pause(false),
      sound: this.sound,
      say: (text) => this.say(text),
    });
    this.mount();
    this.resize();
    this.sound.start();
    this.sound.mute(!this.settings.sound);
    this.go("boot");
    if (began === "code") this.eggs.fire({ kind: "code", code: "konami", screen: "page" });
    this.say(`${this.L.boot}. ${this.map.title}. ${this.L.press}.`);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private freshHero(): Hero {
    return {
      x: -HERO.w,
      feet: 0,
      vy: 0,
      ground: true,
      facing: 1,
      angle: 0,
      crouch: false,
      moving: false,
      weapon: "pistol",
      ammo: Infinity,
      bombs: 10,
      cooldown: 0,
      recoil: 0,
      flash: 0,
      slash: 0,
      reach: 8,
      inv: 0,
      dead: 0,
      dash: 0,
      roll: 0,
      rollDir: 1,
      guard: false,
      running: false,
      dashed: new Set<object>(),
      jumped: -9,
      landedAt: -9,
      impact: 0,
    };
  }

  // The chapter a map tells: map i of the story, chapter i of the site.
  private chapter(map = this.map): Chapter {
    return this.data.chapters.at(MAPS.indexOf(map)) ?? { title: map.title, line: "", pickups: [] };
  }
  private allPickups() {
    return MAPS.flatMap((m) => this.chapter(m).pickups);
  }
  private isLast() {
    return this.stage >= this.order.length - 1;
  }

  // ── The page around it ─────────────────────────────────────────────────────────────────────
  private mount() {
    const { root, canvas, live, end, mute, card, toast, L } = this;
    root.className = "op";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", L.dialog);
    root.tabIndex = -1;
    canvas.className = "op-canvas";
    canvas.setAttribute("aria-hidden", "true");
    live.className = "op-sr";
    live.setAttribute("aria-live", "polite");
    card.className = "op-card";
    card.hidden = true;
    card.setAttribute("aria-hidden", "true"); // the live region says it
    toast.className = "op-toast";
    toast.hidden = true;
    toast.setAttribute("aria-hidden", "true");

    const tools = document.createElement("div");
    tools.className = "op-tools";
    mute.className = "op-btn op-icon";
    mute.dataset.look = "dark";
    mute.type = "button";
    this.paintMute();
    mute.addEventListener("click", () => this.flip("sound"));
    const close = this.button(L.close, () => this.close(), "dark");
    close.classList.add("op-icon");
    close.innerHTML = ICONS.close;
    this.pauseBtn.className = "op-btn op-icon";
    this.pauseBtn.dataset.look = "dark";
    this.pauseBtn.type = "button";
    this.pauseBtn.hidden = true;
    this.pauseBtn.innerHTML = ICONS.pause;
    this.pauseBtn.setAttribute("aria-label", L.keyPause.toLowerCase());
    this.pauseBtn.addEventListener("click", () => this.pause(!this.paused));
    tools.append(this.pauseBtn, mute, close);
    // A tool clicked or tapped hands the keys back to the stage, so Space jumps instead of
    // pressing it again; reached with Tab, it keeps focus, as a keyboard user expects.
    tools.addEventListener(
      "click",
      (e) => e instanceof MouseEvent && e.detail > 0 && root.focus({ preventScroll: true }),
    );

    end.className = "op-end";
    end.hidden = true;
    this.playBtn.className = "op-btn op-end-btn";
    this.playBtn.dataset.end = "play";
    this.playBtn.type = "button";
    this.playBtn.addEventListener("click", () => this.onward());
    const share = { title: L.share, note: touch() ? L.shareNote : L.shareNoteDesktop };
    end.append(
      this.playBtn,
      this.endButton({ kind: "share", words: share, fn: () => void this.shareScore() }),
    );
    if (this.data.contact)
      end.append(
        this.endButton({
          kind: "message",
          words: { title: L.message, note: L.messageNote },
          fn: () => void this.messageMe(),
        }),
      );
    end.append(
      this.endButton({
        kind: "exit",
        words: { title: L.exit, note: L.exitNote },
        fn: () => this.close(),
      }),
    );
    this.mountPad();
    root.toggleAttribute("data-thumb", this.settings.oneThumb);
    root.append(this.styleTag(), canvas, tools, card, this.pad, end, toast, live);
    for (const el of document.body.children)
      if (!el.hasAttribute("inert")) {
        el.setAttribute("inert", "");
        this.inerted.push(el);
      }
    document.body.append(root);
    document.documentElement.style.overflow = "hidden";
    root.focus({ preventScroll: true });

    const { signal } = this.listening;
    window.addEventListener("resize", () => this.resize(), { signal });
    window.visualViewport?.addEventListener("resize", () => this.resize(), { signal });
    window.visualViewport?.addEventListener("scroll", () => this.resize(), { signal });
    window.addEventListener("keydown", (e) => this.keydown(e), { capture: true, signal });
    window.addEventListener(
      "keyup",
      (e) => {
        const k = keyOf(e.key, this.settings.keys);
        if (k && this.oneButton(k)) this.thumbed(thumbOf(this.thumb, "up", this.t));
        else if (k) this.release(k);
        // Some browsers press a button as Space comes up: not a tool's, during a fight.
        const onTool = closestTo({ target: e.target, selector: ".op-tools" });
        if (e.key === " " && onTool && this.fighting()) e.preventDefault();
      },
      { signal },
    );
    const lost = () => this.pause(true, "page");
    window.addEventListener("blur", lost, { signal });
    document.addEventListener("visibilitychange", () => document.hidden && lost(), { signal });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
    // The pointer never aims, as on a cabinet: it moves the screens on, and carries on after a message.
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        this.aloneSince = this.t;
        const box = canvas.getBoundingClientRect();
        const at = { x: (e.clientX - box.left) / this.S, y: (e.clientY - box.top) / this.S };
        if (this.whiteboard) return this.whiteboard.tap(at);
        if (this.reading) return this.press("start");
        if (this.paused) return void (this.menu.tap(at) || this.press("start"));
        if (!this.fighting()) this.screen(at);
      },
      { signal },
    );
  }

  // The touch deck, beside or under the stage, never over it: a thumbstick that follows the
  // left thumb, resting in the middle of its side until touched, and four buttons for the right.
  private mountPad() {
    const { pad, L } = this;
    pad.className = "op-pad";
    pad.hidden = true;
    pad.setAttribute("aria-hidden", "true");
    const stick = document.createElement("div");
    stick.className = "op-stick";
    const ring = document.createElement("div");
    ring.className = "op-ring is-idle";
    const hint = document.createElement("span");
    hint.className = "op-hint";
    hint.innerHTML = glyphSvg(L.keyMove);
    const knob = document.createElement("div");
    knob.className = "op-knob";
    ring.append(knob);
    stick.append(ring, hint);
    let origin: (Pt & { id: number }) | undefined;
    const steer = (e: PointerEvent) => {
      if (!origin || e.pointerId !== origin.id) return;
      const dx = e.clientX - origin.x,
        dy = e.clientY - origin.y;
      const n = Math.hypot(dx, dy);
      const k = n > 34 ? 34 / n : 1;
      knob.style.translate = `${dx * k}px ${dy * k}px`;
      const set = (key: Key, on: boolean) => {
        if (on && this.paused && !this.held.has(key)) return this.press(key); // the menu's rows
        if (on && !this.held.has(key)) {
          this.keysUsed.add(key);
          if (!this.special(key)) this.tap(key); // a flick counts in a combo, and twice runs
          if (this.thumb) this.thumbed(thumbOf(this.thumb, "steer", this.t)); // steered: no tap, no hold
        }
        if (on) this.held.add(key);
        else this.held.delete(key);
      };
      set("left", dx < -14);
      set("right", dx > 14);
      set("up", dy < -20);
      set("down", dy > 20);
    };
    const release = (e: PointerEvent) => {
      if (!origin || e.pointerId !== origin.id) return;
      origin = undefined;
      ring.classList.add("is-idle");
      ring.style.left = ring.style.top = "";
      knob.style.translate = "0 0";
      for (const k of ["left", "right", "up", "down"] as const) this.held.delete(k);
      if (this.thumb) this.thumbed(thumbOf(this.thumb, "up", this.t));
    };
    stick.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (this.reading) return this.press("start");
      // One thumb: the stick is the one button too, a tap to jump, a hold to guard.
      if (this.settings.oneThumb && this.fighting() && !this.paused)
        this.thumb = thumbOf(this.thumb, "down", this.t).thumb;
      stick.setPointerCapture(e.pointerId);
      const box = stick.getBoundingClientRect();
      origin = { x: e.clientX, y: e.clientY, id: e.pointerId };
      ring.classList.remove("is-idle");
      ring.style.left = `${e.clientX - box.left}px`;
      ring.style.top = `${e.clientY - box.top}px`;
      knob.style.translate = "0 0";
    });
    stick.addEventListener("pointermove", steer);
    stick.addEventListener("pointerup", release);
    stick.addEventListener("pointercancel", release);

    const buttons = document.createElement("div");
    buttons.className = "op-buttons";
    for (const [key, text, label] of [
      ["fire", L.keyFire, L.fire],
      ["bomb", L.keyBomb, L.throw],
      ["guard", L.keyGuard, L.guard],
      ["jump", L.keyJump, L.jump],
    ] as const) {
      const b = document.createElement("button");
      b.className = "op-btn op-key";
      b.dataset.key = key;
      b.type = "button";
      b.tabIndex = -1;
      b.setAttribute("aria-label", label);
      b.innerHTML = glyphSvg(text);
      const up = () => this.release(key);
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        this.press(key);
      });
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
      buttons.append(b);
    }
    pad.append(stick, buttons);
  }

  private styleTag() {
    const style = document.createElement("style");
    style.textContent = css; // here, not in the page: the stage's styles arrive with the stage
    return style;
  }

  private button(label: string, fn: () => void, look?: string) {
    const b = document.createElement("button");
    b.className = "op-btn";
    b.type = "button";
    if (look) b.dataset.look = look;
    b.setAttribute("aria-label", label);
    b.innerHTML = glyphSvg(label);
    b.addEventListener("click", fn);
    return b;
  }

  // A button under the debrief says what it does, in two lines that wrap with the room it has.
  private endButton({ kind, words, fn }: { kind: string; words: EndWords; fn: () => void }) {
    const b = document.createElement("button");
    b.className = "op-btn op-end-btn";
    b.dataset.look = "dark";
    b.dataset.end = kind;
    b.type = "button";
    paintEndButton({ button: b, words });
    b.addEventListener("click", fn);
    return b;
  }

  private paintMute() {
    const { mute, sound, L } = this;
    mute.innerHTML = sound.muted ? ICONS.off : ICONS.on;
    mute.setAttribute("aria-label", sound.muted ? L.unmute : L.mute);
  }
  // A setting changed, from the menu, the mute button or M: kept, and handed to what reads it
  // only once. Everything else reads `this.settings` as it draws or moves.
  private flip(row: Switch) {
    this.apply(toggle(this.settings, row));
  }
  private apply(settings: Settings) {
    const before = this.settings;
    this.settings = settings;
    this.store.write(settings);
    if (before.sound !== settings.sound) {
      this.sound.mute(!settings.sound);
      this.paintMute();
    }
    if (before.assist !== settings.assist) this.checkpoint();
    this.root.toggleAttribute("data-thumb", settings.oneThumb);
  }
  private get fx() {
    return effectsOf(this.settings.motion); // the one place the motion switch is read
  }

  // Spoken by screen readers. The region exists before its first words, or they are lost.
  private say(text: string) {
    window.clearTimeout(this.said);
    this.said = window.setTimeout(() => (this.live.textContent = text), 150);
  }

  private flashToast(text: string) {
    this.toast.innerHTML = glyphWords(text);
    this.toast.hidden = false;
    window.clearTimeout(this.toasted);
    const hide = () => {
      if (document.hidden)
        this.toasted = window.setTimeout(hide, 3400); // a post opened over it: it waits
      else this.toast.hidden = true;
    };
    this.toasted = window.setTimeout(hide, 3400);
    this.say(text);
  }

  private close() {
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.said);
    window.clearTimeout(this.toasted);
    this.listening.abort();
    this.off.forEach((f) => f());
    this.sound.stop();
    this.inerted.forEach((el) => el.removeAttribute("inert"));
    document.documentElement.style.overflow = this.overflow;
    this.root.remove();
    this.before?.focus({ preventScroll: true });
    this.done();
  }

  // The stage fills what the touch deck leaves (controls.ts, deckOf), scaled pixel for pixel.
  private resize() {
    const before = { ground: this.gy, width: this.W };
    const view = visibleArea();
    Object.assign(this.root.style, {
      left: `${view.left}px`,
      top: `${view.top}px`,
      width: `${view.width}px`,
      height: `${view.height}px`,
    });
    this.deck = deckOf(view.width, view.height, touch());
    this.tooSmall = !playable(this.stageSize());
    if (this.tooSmall) this.deck = deckOf(view.width, view.height, false); // no deck to say sorry
    const { stage, mode, size } = this.deck;
    this.S = scaleOf(stage.w, stage.h);
    this.W = Math.ceil(stage.w / this.S);
    this.H = Math.ceil(stage.h / this.S);
    const { canvas, S, W, H } = this;
    canvas.style.left = `${stage.x}px`;
    this.root.dataset.deck = mode;
    this.root.style.setProperty("--op-deck", `${size}px`);
    this.root.style.setProperty("--op-deck-under", `${mode === "bottom" ? size : 0}px`);
    this.pad.hidden = mode === "none" || this.tooSmall;
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W * S}px`;
    canvas.style.height = `${H * S}px`;
    this.root.style.setProperty("--op-px", `${Math.min(S, 3)}px`);
    this.root.style.setProperty("--op-px-small", `${Math.min(S, 3) * 0.75}px`);
    this.root.style.setProperty("--op-deck-side", `${mode === "side" ? size : 0}px`);
    this.root.style.setProperty("--op-s", `${S}px`);
    this.ctx.imageSmoothingEnabled = false;
    this.paintMap();
    this.measureEnd();
    if (this.tooSmall) this.say(`${this.L.tooSmallTitle} ${this.L.tooSmall}`);
    if (before.ground === this.gy && before.width === this.W) return;
    this.followGround(before.ground);
    if (this.fighting()) this.pause(true); // a turned phone: nothing hits the hero while they find their grip again
  }

  // The stage the deck leaves, in stage pixels.
  private stageSize() {
    const { stage } = this.deck;
    const scale = scaleOf(stage.w, stage.h);
    return { width: Math.ceil(stage.w / scale), height: Math.ceil(stage.h / scale) };
  }

  // The ground line moved: everything that stood on it, or flew above it, moves with it.
  private followGround(from: number) {
    const move = (height: number) => followGround({ height, from, to: this.gy });
    const { hero } = this;
    hero.feet = move(hero.feet);
    for (const thing of [
      ...this.foes,
      ...this.shots,
      ...this.hostiles,
      ...this.parts,
      ...this.booms,
      ...this.notes,
      ...this.cubes,
    ])
      thing.y = move(thing.y);
    for (const crate of this.crates)
      [crate.y, crate.floor] = [move(crate.y), crate.floor < 0 ? crate.floor : move(crate.floor)];
    for (const item of this.items) [item.y, item.floor] = [move(item.y), move(item.floor)];
    for (const mate of this.mates) mate.feet = move(mate.feet);
    if (this.sweep) this.sweep.y = move(this.sweep.y);
  }

  private paintMap() {
    this.root.style.setProperty("--op-dim", this.map.theme.dim);
    this.groundImg = art.ground(this.W, this.map.length, this.map.theme);
    this.camX = Math.min(this.camX, Math.max(0, (this.lockAt ?? this.map.length) - this.W));
  }

  // ── Sharing the result ─────────────────────────────────────────────────────────────────────
  private result() {
    return {
      played: this.played,
      score: this.score,
      skills: this.got.length,
      total: this.allPickups().length,
    };
  }
  private async shareScore() {
    const url = `${location.origin}${location.pathname}`;
    const text = fill(this.L.shareText, this.L, this.result(), url);
    const card = scoreCard(this.L, this.result(), url, {
      menu: this.map.theme.menu,
      plate: this.map.theme.plate[1],
    });
    const said = toastOf(await shareRun(text, card, touch()), this.L);
    if (said) this.flashToast(said);
  }
  private async messageMe() {
    const contact = this.data.contact;
    if (!contact) return;
    const url = `${location.origin}${location.pathname}`;
    const copied = await messageRun(
      fill(this.L.messageText, this.L, this.result(), url),
      contact.href,
    );
    this.flashToast(copied ? this.L.copied : this.L.copyRefused);
  }

  // ── Input ──────────────────────────────────────────────────────────────────────────────────
  private keydown(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    this.aloneSince = this.t;
    if (k === "escape") {
      e.preventDefault();
      return this.close();
    }
    if (k === "tab") return this.trap(e);
    const onControl = closestTo({ target: e.target, selector: "button, a" });
    // Enter presses a focused control. Space does too, except on the tools over a fight: there
    // it stays the game's, so a tool reached with Tab never toggles under a jump.
    const onTool = closestTo({ target: e.target, selector: ".op-tools" });
    if (onControl && (k === "enter" || (k === " " && !(onTool && this.fighting())))) return;
    const key = keyOf(e.key, this.settings.keys);
    this.eggs.type(e.key, key); // a code, on the title or in pause
    if (this.paused && this.menu.keydown(e.key)) return e.preventDefault(); // a row took its new key
    if (k === "m" && !key) return this.flip("sound");
    if (!key) return;
    e.preventDefault();
    if (e.repeat) return;
    if (this.oneButton(key)) this.thumb = thumbOf(this.thumb, "down", this.t).thumb;
    else this.press(key);
  }

  // One thumb on a keyboard: the jump key is the one button, a tap to jump, a hold to guard.
  private oneButton(key: Key) {
    return this.settings.oneThumb && key === "jump" && this.fighting() && !this.paused;
  }
  private thumbed({ thumb, press, release }: ThumbResult) {
    this.thumb = thumb;
    if (press) this.press(press);
    if (press === "jump") this.held.delete("jump"); // a tap: the whole jump, never cut short
    if (release) this.release(release);
  }

  private press(key: Key) {
    this.held.add(key);
    this.keysUsed.add(key);
    if (this.whiteboard) return this.whiteboard.press(key);
    const go = key === "start" || key === "jump" || key === "fire";
    // A message is up: Enter, Space or a tap carries on, once it has been read.
    if (this.reading) {
      if (go && this.reading > READ) this.carryOnReading();
      return;
    }
    if (this.paused) return this.menu.press(key);
    if (key === "pause") return this.pause(true);
    if (!this.fighting()) {
      if (this.phase === "select" && (key === "left" || key === "right"))
        return this.move(key === "left" ? -1 : 1);
      if (go) this.screen(undefined);
      return;
    }
    if (this.special(key)) return;
    if (key === "guard" && this.carried) return this.useCarried();
    if (key === "guard") this.guardedAt = this.t;
    this.tap(key);
    if (key === "fire") return this.fire(false);
    if (key === "jump") return this.jump();
    if (key === "bomb") return this.throwBomb();
  }

  // A key let go. Letting go of jump on the way up makes a short hop; a touch button is always
  // tapped quickly, so on touch a jump keeps its full height.
  private release(key: Key) {
    this.held.delete(key);
    if (key === "jump" && this.fighting() && this.deck.mode === "none" && !this.settings.oneThumb)
      this.hero.vy = this.jumper.release(this.hero.vy);
  }

  // Tab stays on the mission's own controls while it is open.
  private trap(e: KeyboardEvent) {
    const all = [...this.root.querySelectorAll("button:not([tabindex='-1']), a")].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.offsetParent !== null,
    );
    const first = all.at(0);
    if (!first) return;
    const at = all.findIndex((el) => el === document.activeElement);
    const next = e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length;
    e.preventDefault();
    (all.at(next) ?? first).focus();
  }

  // Any screen where a pause saves something (phases.ts). The debrief's buttons step aside for the
  // menu, and come back with the clock.
  private pause(on: boolean, by: Asks = "player") {
    if (this.paused === on || (on && !pausable({ phase: this.phase, by }))) return;
    this.paused = on;
    this.held.clear();
    this.thumb = undefined;
    if (!on) this.hudState = mark(this.hudState, "keys", this.t); // the keys again, after a pause
    this.sound.music(on || !this.fighting() ? undefined : this.map.music, Boolean(this.boss));
    this.end.hidden = true;
    this.measureEnd();
    if (on) this.menu.open();
    else this.say("");
    if (on) this.eggs.did("paused");
  }

  private fighting() {
    return this.phase === "play" || this.phase === "warning" || this.phase === "fall";
  }

  // Space, a button or a tap outside the fight: moves the screens on.
  private screen(at: Pt | undefined) {
    switch (this.phase) {
      case "boot":
        return this.go("title");
      case "title":
        this.sound.press();
        return this.go(this.picked ? "brief" : "select");
      case "select":
        if (at) {
          const card = this.cardAt(at);
          if (card === undefined) return;
          this.cursor = card;
        }
        return this.confirm();
      case "brief":
        return this.carryOnBrief();
      case "continue":
        return this.carryOn();
      case "clear":
        if (!this.end.hidden) this.onward();
        return;
      default:
    }
  }

  // ── Phases ─────────────────────────────────────────────────────────────────────────────────
  private go(phase: Phase) {
    this.phase = phase;
    this.pt = 0;
    this.pad.hidden = this.deck.mode === "none" || this.tooSmall; // the deck stays put
    this.pauseBtn.hidden = !pausable({ phase, by: "player" }); // on every pointer
    if (phase === "title") [this.stamps, this.aloneSince] = [[], this.t];
    if (phase === "title" && this.stage === 0) this.eggs.run(); // a run starts here
    if (phase === "title") this.eggs.fire({ kind: "time", date: new Date() });
    if (phase === "select")
      this.say(
        `${this.L.select}. ${this.L.hero}. ${this.L.heroLine}. Three more, ${this.L.locked.toLowerCase()}.`,
      );
    if (phase === "brief") {
      this.resetMap();
      const c = this.chapter();
      this.say(
        [
          `${this.L.chapter} ${MAPS.indexOf(this.map) + 1}: ${c.title}. ${c.line}.`,
          this.map.title,
          ...this.map.briefing,
          this.L.controls,
          this.L.pressGo,
        ].join(" "),
      );
    }
    if (phase === "clear") this.showEnd();
  }

  // After a debrief: the next map once this one is finished, or a new campaign.
  private onward() {
    this.end.hidden = true;
    this.measureEnd();
    if (this.failed || this.isLast()) {
      Object.assign(this, {
        failed: false,
        played: [],
        score: 0,
        kills: 0,
        freed: 0,
        seconds: 0,
        got: [],
        lives: 2,
        continues: 0,
        ledger: new Ledger(),
        opened: 0,
        heat: HEAT.start,
        hand: handOf(START, this.settings.assist),
        shield: 0,
        tracker: new Tracker(),
        found: new Set<string>(),
      });
      this.loadMap(0);
      this.go("title");
      return;
    }
    this.loadMap(this.stage + 1);
    this.go("title"); // the next operation, unlocked, opens on its own title card
  }

  private loadMap(stage: number) {
    this.stage = stage;
    const map = this.order.at(stage);
    if (map) this.map = map;
    this.camX = 0;
    this.paintMap();
  }

  // A new map: the level back to its start; the run (score, lives, skills found) carries on.
  private resetMap() {
    this.eggs.enter();
    Object.assign(this, {
      camX: 0,
      lockAt: undefined,
      ev: 0,
      queue: [],
      crateIndex: 0,
      crates: [],
      items: [],
      mates: [],
      boards: [],
      crash: undefined,
      degraded: false,
      boostUntil: 0,
      loopZone: undefined,
      mechanic: undefined,
      props: [],
      carried: undefined,
      caffeineUntil: 0,
      debugUntil: 0,
      introduced: new Set<string>(),
      slowUntil: 0,
      busyUntil: 0,
      foes: [],
      shots: [],
      hostiles: [],
      parts: [],
      booms: [],
      notes: [],
      banners: [],
      cubes: [],
      waves: [],
      sweep: undefined,
      turret: undefined,
      boss: undefined,
      revealed: 0,
      typed: 0,
      briefPage: 0,
      cleared: 0,
      chain: 0,
      lastKill: -9,
      energy: 50,
      alerts: [],
      stop: 0,
      jumper: new Jumper(),
      spots: new Spots(),
      mercy: mercyOf(0),
    });
    const bombs = this.hero.bombs;
    this.hero = this.freshHero();
    this.hero.feet = this.gy;
    if (this.stage > 0) this.hero.bombs = Math.max(bombs, 6);
    this.here = {
      deaths: 0,
      fired: 0,
      landed: 0,
      freed: 0,
      seconds: 0,
      bestChain: 0,
      exercises: { asked: 0, solved: 0, points: 0 },
      from: this.score,
      beaten: false,
    };
    this.whiteboard = undefined;
    this.colleagues.clear();
    this.review = [];
    this.end.hidden = true;
    this.sound.music(undefined);
  }

  private briefLines() {
    const w = Math.min(this.W - 16, 280) - 14;
    const hh = String(this.started.getHours()).padStart(2, "0"),
      mm = String(this.started.getMinutes()).padStart(2, "0");
    const c = this.chapter();
    return {
      w,
      title: this.map.title,
      head: [
        ...wrap(`${this.L.chapter} ${MAPS.indexOf(this.map) + 1}/${MAPS.length} · ${c.title}`, w),
        ...wrap(c.line, w),
      ],
      lines: [`${hh}:${mm} · ${this.map.time}`, ...this.map.briefing.flatMap((l) => wrap(l, w))],
    };
  }

  private startPlay() {
    this.go("play");
    this.hero.x = Math.max(this.hero.x, 20);
    this.hints = cue(this.hints, "start", this.lesson(this.hero.x));
    this.banners.push({ title: this.L.go, big: true, t: 0, dur: 1.1 });
    this.sound.go();
    this.sound.music(this.map.music);
  }

  // Character select: one card is the hero, three are locked.
  private cards() {
    const gap = 4;
    const cw = Math.min(54, Math.floor((this.W - 16 - gap * 3) / 4)),
      ch = Math.round(cw * 1.45);
    const x0 = Math.round((this.W - (cw * 4 + gap * 3)) / 2),
      y0 = Math.round(this.H * 0.28);
    return Array.from({ length: 4 }, (_, i) => ({ x: x0 + i * (cw + gap), y: y0, w: cw, h: ch }));
  }
  private cardAt(p: Pt) {
    const i = this.cards().findIndex(
      (c) => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h,
    );
    return i < 0 ? undefined : i;
  }
  private move(dir: number) {
    if (this.chosen >= 0) return;
    this.cursor = (this.cursor + dir + 4) % 4;
    this.sound.tick();
    this.say(this.cursor === 0 ? `${this.L.hero}. ${this.L.heroLine}.` : this.L.locked);
  }
  private confirm() {
    if (this.chosen >= 0) return;
    if (this.cursor !== 0) {
      this.nope = 0.4;
      this.sound.empty();
      this.say(this.L.locked);
      return;
    }
    this.chosen = 0;
    this.pt = 0;
    this.sound.stamp();
    this.sound.press();
    this.say(`${this.L.hero}. ${this.L.ready}`);
  }

  // ── A message: the game stops until it has been read ───────────────────────────────────────
  // The skill's card, with what came with it: a weapon, bombs, a life, or nothing at all.
  private showCard(p: Pickup, unlocked: string | undefined) {
    const { card, L } = this;
    const pickups = this.chapter().pickups;
    const line = (text: string, size: string) =>
      `<span class="op-line" data-size="${size}">${glyphWords(text)}</span>`;
    const lore = loreOf(p.name);
    card.innerHTML = [
      p.marks.length ? `<span class="op-marks">${p.marks.join(" ")}</span>` : "",
      line(p.name.toUpperCase(), "big"),
      line(this.fact(p).split(" · ")[0] ?? "", "mid"),
      line(p.places.join(", ").toUpperCase(), "mid"),
      unlocked ? line(`${L.unlocked}: ${unlocked}`, "gold") : "",
      lore ? line(lore.toUpperCase(), "lore") : "",
      line(`${L.skills} ${pickups.indexOf(p) + 1}/${pickups.length}`, "dim"),
      `<span class="op-carry">${glyphWords(touch() ? L.tap : L.resume)}</span>`,
    ].join("");
    card.hidden = false;
    this.reading = 0.001;
    this.held.clear();
    const got = unlocked ? `${L.unlocked.toLowerCase()}: ${unlocked.toLowerCase()}. ` : "";
    this.say(`${p.name}: ${this.fact(p, true)}. ${got}${lore ?? ""} ${touch() ? L.tap : L.resume}`);
  }
  private carryOnReading() {
    this.reading = 0;
    this.card.hidden = true;
    this.hero.inv = Math.max(this.hero.inv, 0.6); // a breath to find your feet again
  }

  // ── Frame ──────────────────────────────────────────────────────────────────────────────────
  private frame = (now: number) => {
    const passed = now - this.last;
    const dt = Math.min(0.05, passed / 1000);
    const began = performance.now();
    this.last = now;
    this.step(dt);
    const paint = this.tooSmall ? () => this.drawTooSmall() : () => this.draw();
    if (this.lagging(dt)) paint();
    if (this.fighting() && !this.paused)
      this.perf?.sample({
        frame: passed,
        work: performance.now() - began,
        finale: this.phase === "fall",
      });
    this.raf = requestAnimationFrame(this.frame);
  };

  // Degraded, the stage draws a frame now and then: twelve a second, and it shows.
  private lagging(dt: number) {
    if (!this.degraded || !this.fighting()) return true;
    this.stutter += dt;
    if (this.stutter < 1 / 12) return false;
    this.stutter = 0;
    return true;
  }

  // One tick of the clock: a message waits to be read, a heavy blow holds, or the world moves.
  private step(dt: number) {
    if (this.crash) return this.crashing(dt);
    if (this.whiteboard) {
      this.whiteboard.tick(dt);
      return;
    }
    if (this.reading) {
      this.reading += dt;
      this.card.classList.toggle("is-ready", this.reading > READ);
      return;
    }
    if (this.stop > 0) {
      this.stop -= dt;
      return;
    }
    if (!this.paused && !this.tooSmall) this.update(dt * this.hand.speed);
  }

  private update(dt: number) {
    this.t += dt;
    this.pt += dt;
    this.shake = Math.max(0, this.shake - dt * 18);
    this.nope = Math.max(0, this.nope - dt);
    // The music grows with the fight: foes in sight, a streak going, the boss.
    const inSight = this.foes.filter((f) => f.x > this.camX - 8 && f.x < this.camX + this.W).length;
    const streak = this.t - this.lastKill <= CHAIN ? this.chain : 0;
    this.sound.heat(heatOf({ boss: Boolean(this.boss), foes: inSight, chain: streak }));
    this.eggs.tick();
    switch (this.phase) {
      case "boot":
        return this.updateBoot(dt);
      case "title":
        return this.updateTitle();
      case "select":
        if (this.chosen >= 0 && this.pt > 1.3) {
          this.chosen = -1;
          this.picked = true;
          this.go("brief");
        } else if (this.chosen < 0 && this.pt > SELECT_TIME) {
          this.cursor = 0; // the clock runs out: the one who can go, goes
          this.confirm();
        }
        return;
      case "brief":
        this.updateHero(dt);
        if (this.typed < this.briefChars()) {
          const before = Math.floor(this.typed);
          this.typed += 34 * dt;
          if (Math.floor(this.typed) !== before && before % 2 === 0) this.sound.type();
        }
        return;
      case "continue":
        this.countdown -= dt;
        if (Math.ceil(this.countdown) !== Math.ceil(this.countdown + dt)) this.sound.tick();
        if (this.countdown <= 0) {
          this.go("over");
          this.sound.gameOver();
          this.say(this.L.failed);
        }
        return;
      case "over":
        if (this.pt > 3) {
          this.failed = true;
          this.played.push({ title: this.map.title, rank: "-" });
          this.go("clear");
        }
        return;
      case "clear":
        this.updateHero(dt);
        this.effects(dt);
        if (this.end.hidden && this.pt > 2.6) this.openEnd();
        return;
      default:
        this.seconds += dt;
        this.here.seconds += dt;
        this.energy = Math.min(ENERGY.max, this.energy + ENERGY.regen * dt);
        this.adjust(dt);
        this.level();
        if (this.thumb) this.thumbed(thumbOf(this.thumb, "tick", this.t));
        this.updateHero(dt);
        this.updateFoes(dt);
        this.updateTurret(dt);
        this.updateBoss(dt);
        this.updateShots(dt);
        this.updateHostiles(dt);
        this.updateThings(dt);
        this.effects(dt);
        this.teach();
        if (this.phase === "warning" && this.pt > 2.4) this.bossIn();
        if (this.phase === "fall" && this.pt > 3.8) {
          this.reviewMap();
          this.played.push({ title: this.map.title, rank: this.rank() });
          this.go("clear");
          this.sound.fanfare();
        }
    }
  }

  // The difficulty follows the player: the heat sits a little above what they have shown lately,
  // inside the band the ladder's tier allows (director.ts, difficulty.ts).
  private band() {
    const { heat } = this.hand;
    return { floor: floorOf(this.played.length, this.seconds / 60, heat), ceiling: heat.ceiling };
  }
  private adjust(dt: number) {
    this.tracker.tick(dt);
    this.heat = heatToward(this.heat, this.tracker.skill(), this.band(), dt);
  }
  private tune() {
    return tuningOf(this.heat, this.hand);
  }
  // The boss's rest between two attacks: its phase's bars at the boss's tempo, on the beat.
  private restFor(bars: number) {
    return restOf({ bars, bar: barOf(this.map.music, true), scale: this.tune().rest });
  }
  // A checkpoint: a crate about to fill, a respawn, a lock cleared, the Assist switch. The ladder
  // reads how far the run is from par and moves one row at most; Assist caps the tier and renews
  // its shield.
  private checkpoint() {
    const { map, here } = this;
    const run = { ...here, x: this.camX, length: map.length, par: map.par, lives: this.lives };
    const tier = this.eggs.cheated() ? "principal" : tierOf(distanceFromPar(run), this.hand.tier);
    this.hand = handOf(tier, this.settings.assist);
    this.shield = this.hand.shield;
  }

  // Teach by doing (hints.ts): what is in sight asks for its key, once, and the hint up comes
  // down with the key's first use or its time.
  private lesson(x: number) {
    return { x, now: this.t, used: this.keysUsed };
  }
  private teach() {
    const seen = (x: number) => x > this.camX - 8 && x < this.camX + this.W;
    this.hints = settle(this.hints, this.lesson(0));
    const crate = this.crates.find((c) => c.floor >= 0 && seen(c.x));
    if (crate) this.hints = cue(this.hints, "crate", this.lesson(crate.x));
    for (const f of this.foes)
      if (f.kind !== "robot" && seen(f.x))
        this.hints = cue(this.hints, f.kind, this.lesson(f.kind === "bug" ? f.x : this.hero.x));
  }

  private updateBoot(dt: number) {
    const n = this.L.boot.length;
    const crossed = (at: number) => this.pt >= at && this.pt - dt < at;
    for (let i = 0; i < n; i++)
      if (this.L.boot[i] !== " " && crossed(0.3 + i * 0.11)) this.sound.letter(i);
    const done = 0.3 + n * 0.11 + 0.15;
    if (crossed(done)) {
      this.sound.chime();
      this.shake = 2;
    }
    if (crossed(done + 0.5)) this.sound.shine();
    if (this.pt > done + 2.4) this.go("title");
  }

  private updateTitle() {
    const shots = 6;
    const k = Math.floor((this.pt - 0.3) / 0.16);
    if (k >= 0 && k < shots && this.stamps.length <= k) {
      this.stamps.push({ x: rand(0.08, 0.92), y: rand(0.15, 0.85) });
      this.sound.shoot(true);
      this.shake = 2;
    }
    if (this.stamps.length === shots && this.pt > 0.3 + shots * 0.16 + 0.1) {
      this.stamps.push({ x: -1, y: -1 }); // the name has slammed on
      this.sound.stamp();
      this.shake = 4;
    }
  }

  // ── The level ──────────────────────────────────────────────────────────────────────────────
  private level() {
    const { W, map } = this;
    for (let e = map.events.at(this.ev); e && e.at <= this.camX + W; e = map.events.at(this.ev)) {
      this.ev++;
      this.fireEvent(e);
    }
    const due = this.queue.filter((q) => q.at <= this.t);
    if (due.length) {
      this.queue = this.queue.filter((q) => q.at > this.t);
      for (const q of due) {
        if (q.chute) this.placeCrate(Math.round(this.camX + rand(W * 0.45, W - 20)), -16, true);
        else if (q.spawn) this.spawnFoe(q.spawn, q.from ?? "right", q.lock, q.extra === true);
      }
    }
    // A lock opens once its wave, its crates and its turret are down.
    if (this.lockAt !== undefined && this.phase === "play" && !this.boss) {
      const id = this.lockId;
      const busy =
        this.queue.some((q) => q.lock === id) ||
        this.foes.some((f) => f.lock === id) ||
        this.turret?.lock === id ||
        this.crates.some((c) => c.floor < 0);
      if (!busy) {
        this.lockAt = undefined;
        this.cleared = this.t;
        this.checkpoint();
      }
    }
    // The camera follows, never back, never past a lock.
    const stop = (this.lockAt ?? map.length) - W;
    this.camX = Math.max(0, Math.min(stop, Math.max(this.camX, this.hero.x - W * 0.38)));
  }

  private fireEvent(e: MapEvent) {
    const { gy } = this;
    switch (e.kind) {
      case "crate":
        return this.placeCrate(e.x, gy - (e.h ?? 0) - 10, false);
      case "mate":
        this.mates.push({ x: e.x, feet: gy - (e.h ?? 0), state: "bound", t: 0, gift: e.gift });
        return;
      case "exercise":
        this.boards.push({ x: e.x, id: e.id, used: false });
        return;
      case "incident":
        if (e.x !== undefined)
          return void this.boards.push({ x: e.x, id: e.id, used: false, kiosk: true });
        this.crash = { id: e.id, t: 0 };
        this.haptics.buzz(HAPTICS.crash);
        this.held.clear();
        this.sound.music(undefined);
        this.sound.boom(true);
        this.shake = 6;
        return;
      case "prop":
        this.props.push({ id: e.id, x: e.x });
        return;
      case "colleague":
        this.colleagues.add({ id: e.id, x: e.x });
        this.say(COLLEAGUES[e.id].name);
        return;
      case "loop":
        this.loopZone = {
          from: e.from,
          to: e.to,
          loop: { stage: 0, skipped: false },
          entered: false,
          done: false,
        };
        return;
      case "spawn":
        return trimWave([e.spawn], this.hand.tier).forEach((s) => this.enqueue(s, -1));
      case "lock": {
        const id = ++this.lockId;
        this.lockAt = e.x;
        trimWave(e.wave, this.hand.tier).forEach((s) => this.enqueue(s, id));
        for (let i = 0; i < (e.chutes ?? 0); i++)
          this.queue.push({ at: this.t + 2 + i * 3, lock: id, chute: true });
        if (e.turret !== undefined) {
          const hp = toughen(this.map.turret.hp, this.tune().boss);
          this.turret = {
            x: e.turret,
            hp,
            max: hp,
            t: 0,
            next: 1.5,
            telegraph: 0,
            mode: "shell",
            burst: 0,
            flash: 0,
            lock: id,
          };
          this.say(this.map.turret.name);
        }
        return;
      }
      case "boss":
        this.lockAt = this.map.length;
        this.go("warning");
        this.sound.music(undefined);
        this.sound.warn();
        this.banners = [];
        this.say(this.map.warning);
    }
  }

  // A wave's foes enter on the song's half bars, from the next one: the map's gaps and delays
  // sit on the beat, and at ease the heat's pace stretches them by whole half bars.
  private enqueue(s: Spawn, lock: number) {
    const start = this.t + (this.sound.untilHalfBar() ?? 0);
    const { half } = beatsOf(this.map.music);
    for (const at of spawnTimesOf(s, { half, pace: this.tune().pace }))
      this.queue.push({ at: start + at, spawn: s.foe, from: s.from, lock });
  }

  // A crate about to fill is a checkpoint: the ladder decides what it holds beside the skill.
  private placeCrate(x: number, y: number, chute: boolean) {
    this.checkpoint();
    const p = this.chapter().pickups.at(this.crateIndex);
    const weapon = weaponOf(this.map.loot, this.crateIndex);
    const holds = crateOf(this.hand.tier, Math.random());
    const stencil = this.eggs.stencil(x, chute);
    this.crateIndex++;
    this.crates.push({ p, weapon, holds, stencil, x, y, seed: rand(0, 6), floor: chute ? -1 : y });
  }

  private spawnFoe(kind: FoeKind, from: "right" | "left", lock: number, extra: boolean) {
    const x = from === "left" ? this.camX - 16 : this.camX + this.W + 6;
    const spec = FOES[kind];
    const hp = spec.toughens ? toughen(spec.health, this.tune().tough) : spec.health;
    const { half } = beatsOf(this.map.music);
    // One from behind is called out at the edge it comes from.
    if (from === "left" && !extra) {
      this.alerts.push({ side: -1, t: 0 });
      this.sound.tick();
    }
    const y = kind === "drone" ? -10 : this.gy - spec.height;
    this.foes.push({
      kind,
      x,
      y,
      vy: 0,
      w: spec.width,
      h: spec.height,
      hp,
      t: 0,
      flash: 0,
      facing: from === "left" ? 1 : -1,
      state: "walk",
      timer: rand(1, 2),
      ground: kind !== "drone",
      lock,
      hopped: false,
      away: 0,
      dazed: 0,
      lifted: false,
      juggles: 0,
      ...this.skinOf(kind),
    });
    // At ease, the player meets one more now and then, half a bar behind.
    if (!extra && Math.random() < this.tune().extra)
      this.queue.push({ at: this.t + half, spawn: kind, from, lock, extra: true });
  }

  // ── The whiteboards: walking into one opens it, and the fight waits for the answer ─────────
  private walkUpToBoards() {
    const board = this.boards.find(
      (b) => !b.used && Math.abs(this.hero.x + 8 - b.x) < 8 && this.hero.dead <= 0,
    );
    if (!board) return;
    board.used = true;
    this.held.clear();
    if (board.kiosk && !this.degraded)
      return void this.banners.push({ title: this.L.allGreen, t: 0, dur: 1.4 });
    this.openBoard(board);
  }

  private openBoard(board: Board) {
    this.whiteboard = new Whiteboard(EXERCISES[board.id], {
      ctx: this.ctx,
      size: () => ({ W: this.W, H: this.H }),
      frame: ({ x, y, w, h }) => this.frame3(x, y, w, h),
      labels: this.L,
      touch: touch(),
      sound: {
        tick: () => this.sound.tick(),
        press: () => {
          this.sound.chime();
          this.haptics.buzz(HAPTICS.right);
        },
        nope: () => {
          this.sound.empty();
          this.haptics.buzz(HAPTICS.wrong);
        },
      },
      say: (text) => this.say(text),
      done: (answers) => this.closeBoard({ id: board.id, answers }),
      firstTime: this.opened++ === 0,
    });
  }

  // The answers count: points and the code review for a quiz, debt and perks for a decision.
  private closeBoard({ id, answers }: { id: keyof typeof EXERCISES; answers: readonly Answer[] }) {
    const exercise = EXERCISES[id];
    const result = resultOf({ exercise, answers });
    this.whiteboard = undefined;
    this.hero.inv = Math.max(this.hero.inv, 0.8);
    this.score += result.points;
    if (exercise.kind === "quiz")
      this.here.exercises = {
        asked: this.here.exercises.asked + 1,
        solved: this.here.exercises.solved + (result.solved ? 1 : 0),
        points: this.here.exercises.points + result.points,
      };
    if (result.debt > 0)
      this.ledger.owe({ reason: exercise.id, amount: result.debt, stage: this.stage });
    if (result.debt < 0) this.ledger.repay({ amount: -result.debt, stage: this.stage });
    if (result.name) this.ledger.name(result.name);
    if (exercise.kind === "incident") return this.afterIncident(result.solved);
    result.perks.forEach((perk) => this.grant(perk));
    const banner =
      exercise.kind === "quiz"
        ? `${result.solved ? this.L.solved : this.L.reviewQuality} +${result.points}`
        : `${this.L.context}: ${this.ledger.contextName() ?? exercise.title}`;
    this.banners.push({ title: banner, t: 0, dur: 1.8 });
  }

  // Fixed: green build and double points for a while; not fixed: the rest of the map plays broken.
  private afterIncident(fixed: boolean) {
    this.sound.music(this.map.music, Boolean(this.boss));
    this.degraded = !fixed;
    if (fixed) this.haptics.buzz(HAPTICS.green);
    if (fixed) this.boostUntil = this.t + 15;
    this.banners.push({ title: fixed ? this.L.buildGreen : this.L.degradedMode, t: 0, dur: 2.2 });
    this.say(fixed ? this.L.buildGreen : this.L.degradedMode);
  }

  // The crash: a second of torn frames, then the terminal.
  private crashing(dt: number) {
    const crash = this.crash;
    if (!crash) return;
    crash.t += dt;
    if (crash.t < 1.1) return;
    this.crash = undefined;
    this.openBoard({ x: this.hero.x, id: crash.id, used: true });
  }

  private grant(perk: Perk) {
    const perks = {
      bombs: () => (this.hero.bombs += 3),
      weapon: () => {
        this.hero.weapon = "spread";
        this.hero.ammo = WEAPONS.spread.ammo;
      },
      language: () => this.ledger.learnTheLanguage(),
      faster: () => this.tuneLoop(faster),
      skipTests: () => this.tuneLoop(skipTests),
    } as const satisfies { [K in Perk]: () => void };
    perks[perk]();
  }

  // ── The feedback loop: in its zone the gun is the CI cannon, each shot waits for its build ───
  private loopStage() {
    const zone = this.loopZone;
    return zone
      ? stageOf({ loop: zone.loop, stages: LOOP_STAGES, skipped: TESTS_SKIPPED })
      : undefined;
  }
  private inLoop() {
    return this.loopZone?.entered === true && !this.loopZone.done;
  }
  private tuneLoop(change: (loop: Loop) => Loop) {
    const zone = this.loopZone;
    if (!zone) return;
    zone.loop = change(zone.loop);
    this.haptics.buzz(HAPTICS.faster);
    const stage = this.loopStage();
    if (stage) this.banners.push({ title: `${stage.label} · ${stage.eta}`, t: 0, dur: 2 });
  }
  // Entering, the gun turns into the cannon; leaving it fast, the hero keeps HOT RELOAD.
  private walkTheLoop() {
    const zone = this.loopZone;
    if (!zone || zone.done) return;
    if (!zone.entered && this.hero.x >= zone.from) {
      zone.entered = true;
      this.hero.weapon = "pistol";
      this.hero.ammo = Infinity;
      this.banners.push({ title: this.L.loopIn, t: 0, dur: 2.2 });
      this.say(this.L.loopIn);
    }
    if (!zone.entered || this.hero.x <= zone.to) return;
    zone.done = true;
    const fast = !zone.loop.skipped && zone.loop.stage >= LOOP_STAGES.length - 1;
    if (!fast) return;
    this.hero.weapon = "reload";
    this.hero.ammo = WEAPONS.reload.ammo;
    this.banners.push({ title: `${this.L.reload}!`, t: 0, dur: 2 });
  }
  // A shot of the cannon: it builds, flakes, or ships a bug; "cannon" means it fires.
  private loopShot() {
    const stage = this.loopStage();
    if (!stage || !this.inLoop()) return "gun";
    const shot = shotOf({ stage, roll: Math.random() });
    this.hero.cooldown = stage.build;
    if (shot === "fire") return "cannon";
    const text = shot === "flaky" ? this.L.retry : this.L.bugInProd;
    this.notes.push({ x: this.hero.x + 8, y: this.hero.feet - 24, text, t: 0, color: INK.rust });
    this.sound.empty();
    if (shot === "backfire") this.spawnFoe("bug", "left", -1, true);
    return "held";
  }

  // What a hostile does when it hits the ground: shells and bombs blow up, the rest crumble.
  private land(h: Hostile) {
    const { gy, hero } = this;
    const explode = () => {
      this.boomAt(h.x, gy - 4, 10, 0.45);
      this.sound.boom();
      if (Math.abs(hero.x + 8 - h.x) < 13 && hero.feet > gy - 14) this.kill();
    };
    const landings = {
      shell: explode,
      bomb: explode,
      brick: () => this.burst(h.x, gy - 2, 6, [...this.map.theme.volley], 50),
      invite: () => this.burst(h.x, gy - 2, 4, [INK.white, INK.rust], 30),
      bullet: () => undefined,
      nit: () => undefined,
    } as const satisfies { [K in Hostile["kind"]]: () => void };
    landings[h.kind]();
  }

  private drawHostile(h: Hostile) {
    const { ctx, t, map } = this;
    const painters = {
      bullet: () => {
        art.disc(ctx, h.x, h.y, 2, INK.soot);
        art.rect(ctx, h.x - 1, h.y - 1, 2, 2, Math.floor(t * 20) % 2 ? INK.goldLight : INK.ember);
      },
      brick: () => art.block(ctx, h.x - 2, h.y - 1, 4, 3, map.theme.volley[0]),
      nit: () => art.nitBubble(ctx, h.x, h.y),
      invite: () => art.inviteDrop(ctx, h.x, h.y),
      shell: () => art.block(ctx, h.x - 1, h.y - 1, 3, 3, INK.mortar),
      bomb: () => art.block(ctx, h.x - 1, h.y - 1, 3, 3, INK.soot),
    } as const satisfies { [K in Hostile["kind"]]: () => void };
    painters[h.kind]();
  }

  // ── What lies around, Little Fighter style: crouch and fire to grab, fire to throw, guard to use ─
  private grabOrThrow() {
    const { hero } = this;
    if (this.carried) return this.throwCarried();
    const near = this.props.find((p) => Math.abs(hero.x + 8 - p.x) < 10);
    if (!near || !hero.crouch || !hero.ground) return false;
    this.props = this.props.filter((p) => p !== near);
    this.carried = near.id;
    this.carriedAt = this.t;
    hero.cooldown = 0.3; // a held trigger does not throw it straight away
    this.sound.pickup();
    this.notes.push({
      x: hero.x + 8,
      y: hero.feet - 34,
      text: this.L.carrying,
      t: 0,
      color: INK.goldLight,
    });
    return true;
  }

  private throwCarried() {
    const { hero } = this;
    const id = this.carried;
    if (!id) return false;
    this.carried = undefined;
    hero.cooldown = 0.35;
    const running = hero.running ? 1.5 : 1; // a running throw goes further
    this.shots.push({
      kind: "prop",
      prop: id,
      x: hero.x + 8,
      y: hero.feet - 24,
      vx: hero.facing * 170 * running,
      vy: -130,
      dmg: PROPS[id].damage,
      life: 3,
      hits: new Set(),
      bounces: 0,
    });
    this.sound.toss();
    return true;
  }

  private useCarried() {
    const id = this.carried;
    if (!id) return;
    const prop = PROPS[id];
    this.notes.push({
      x: this.hero.x + 8,
      y: this.hero.feet - 34,
      text: prop.used,
      t: 0,
      color: prop.use === "none" ? INK.rust : INK.goldLight,
    });
    const uses = {
      caffeine: () => {
        this.caffeineUntil = this.t + BUZZ.caffeine;
        this.carried = undefined;
        this.sound.oneUp();
      },
      debug: () => {
        this.debugUntil = this.t + BUZZ.debug;
        for (const f of this.foes.filter((foe) => foe.x > this.camX && foe.x < this.camX + this.W))
          f.dazed = BUZZ.debug;
        this.carried = undefined;
        this.sound.chime();
      },
      none: () => this.sound.empty(), // a keyboard is not a drink: still held
    } as const satisfies { [K in typeof prop.use]: () => void };
    uses[prop.use]();
  }

  // A thrown thing hits, bounces if it can, and is spent: coffee splashes, a keyboard thuds.
  private flyProp(s: Shot, hit: object | undefined) {
    const prop = s.prop ? PROPS[s.prop] : undefined;
    if (!prop) return void (s.life = 0);
    const landed = s.y >= this.gy - 1;
    if (hit && !s.hits.has(hit)) {
      s.hits.add(hit);
      this.here.landed++;
      this.damage(hit, prop.damage, s);
      const foe = this.foes.find((f) => f === hit);
      if (foe) foe.x += Math.sign(s.vx) * 10; // knocked back, as in the brawlers
    }
    if (!hit && !landed) return;
    if (s.bounces < prop.bounces) {
      s.bounces++;
      [s.vy, s.vx] = [-150, s.vx * -0.7];
      if (landed) s.y = this.gy - 2;
      this.sound.jump();
      return;
    }
    s.life = 0;
    const board = s.prop === "duck" ? this.boardNear(s.x) : undefined;
    if (board) this.eggs.did("duck", { x: board.x, y: this.gy - 30 });
    if (prop.splash) return this.blast(s.x, Math.min(s.y, this.gy - 2), prop.splash, 1);
    this.burst(s.x, s.y, 8, [INK.stoneLight, INK.soot], 60);
    this.sound.thud();
  }

  // A whiteboard still to do, where a rubber duck landed: thrown at it, the duck solves it.
  private boardNear(x: number) {
    return this.boards.find((b) => !b.used && !b.kiosk && Math.abs(b.x - x) < 14);
  }
  private solveBoard(x: number) {
    const board = this.boardNear(x);
    if (!board) return;
    board.used = true;
    const done = this.here.exercises;
    this.here.exercises = { ...done, asked: done.asked + 1, solved: done.solved + 1 };
  }

  private drawProps() {
    const { ctx, hero } = this;
    for (const p of this.props) {
      art.item(ctx, { id: p.id, x: p.x - 6, y: this.gy - 8 });
      const away = Math.abs(hero.x + 8 - p.x);
      if (this.carried || away > 24) continue;
      // Near, its name; right over it, how to take it: one line at a time.
      const close = away < 12;
      this.hint({
        text: close ? this.L.grab : PROPS[p.id].name,
        x: p.x,
        y: this.gy - 17,
        ink: close ? INK.goldLight : INK.sand,
      });
    }
  }

  // A word over the world, kept whole on the stage near an edge.
  private hint({ text, x, y, ink }: { text: string; x: number; y: number; ink: string }) {
    const half = textWidth(text) / 2;
    const at = Math.max(this.camX + 4 + half, Math.min(this.camX + this.W - 4 - half, x));
    drawText(this.ctx, text, at, y, 1, ink, { outline: INK.soot, align: "center" });
  }

  // ── The boss's mechanic: what it may ask of the fight ───────────────────────────────────────
  private arena(): Arena {
    return {
      boss: () => {
        const b = this.boss;
        return b ? { x: b.x, top: this.gy - BOSS.h - b.hop, ratio: b.hp / b.max } : undefined;
      },
      gy: () => this.gy,
      hurt: (damage) => this.bossHealth(-damage),
      heal: (health) => this.bossHealth(health),
      labels: this.L,
      context: () => this.ledger.contextName() ?? this.L.booking,
      fluent: () => this.ledger.speaksTheLanguage() || this.t < this.debugUntil,
      root: () => this.eggs.root(),
      owes: (reason) => this.ledger.reasons().includes(reason),
      note: ({ x, y, text, bad }) =>
        this.notes.push({ x, y, text, t: 0, color: bad ? INK.rust : INK.goldLight }),
      banner: (title) => this.banners.push({ title, t: 0, dur: 1.8 }),
      burst: ({ x, y }) =>
        this.burst(x, y, 12, [INK.gold, ...this.map.theme.debris.slice(0, 3)], 90),
      cube: ({ x, y, label }) =>
        this.cubes.push({
          x,
          y,
          vx: rand(-60, 60),
          vy: -140,
          color: this.map.theme.debris.at(0) ?? INK.gold,
          label,
        }),
      lob: (from) => this.lob(from, { x: this.hero.x + 8, y: this.gy }, "brick", 1.1),
    };
  }

  private bossHealth(change: number) {
    const b = this.boss;
    if (b) b.hp = healthAfter({ parts: this.mechanic?.health(), hp: b.hp, change, max: b.max });
  }

  // A weak point can bring the boss down as well as a blow on its body; it falls only once.
  private bossFallen() {
    const b = this.boss;
    if (b && falls({ hp: b.hp, fighting: b.state !== "drop" && this.phase === "play" }))
      this.bossDown();
  }

  // ── The office and the night shift: a new foe wears the hour's clothes, named once ──────────
  private skinOf(kind: FoeKind) {
    const skin = ROSTERS[this.shift][kind];
    const named = !this.introduced.has(skin.name); // the first of its kind wears its name a moment
    this.introduced.add(skin.name);
    return { look: skin.look, trait: skin.trait, revived: false, named };
  }

  // A nit: guarded, it is resolved; landed, the hero is slowed. An invite: no shooting for a while.
  private officeHit(h: Hostile) {
    const at = { x: this.hero.x + 8, y: this.hero.feet - 26 };
    const front = Math.sign(h.vx) === -this.hero.facing;
    if (h.kind === "nit" && this.hero.guard && front) {
      this.score += POINTS.nit;
      this.notes.push({ ...at, text: this.L.resolved, t: 0, color: INK.goldLight });
      this.eggs.fire({ kind: "colleague", id: "nitpicker", deed: "guarded", at });
      return;
    }
    if (h.kind === "nit") this.slowUntil = this.t + 1.2;
    if (h.kind === "invite") this.busyUntil = this.t + 1.3;
    const text = h.kind === "nit" ? (h.text ?? "NIT") : this.L.busy;
    this.notes.push({ ...at, text, t: 0, color: INK.rust });
    this.sound.empty();
  }

  // The PM's quick change: more foes for the fight in progress.
  private growScope(extra: number) {
    if (this.lockAt === undefined || extra <= 0) return;
    this.enqueue({ foe: "robot", n: extra, gap: 1, delay: 1.2 }, this.lockId);
    this.banners.push({ title: this.L.scopeCreep, t: 0, dur: 1.8 });
  }

  // Each look is drawn by its own painter; the hour decides which.
  private drawFoe(f: Foe) {
    const { ctx, map } = this;
    const flash = f.flash > 0;
    const painters = {
      ticket: () => art.ticket(ctx, f.x, f.y, f.t, flash),
      race: () => {
        ctx.globalAlpha = 0.55;
        art.bug(ctx, f.x - 3, f.y, f.facing, map.theme, f.t, flash);
        art.bug(ctx, f.x + 3, f.y, f.facing, map.theme, f.t + 0.3, flash);
        ctx.globalAlpha = 1;
      },
      reorg: () => {
        art.robot(
          ctx,
          f.x,
          f.y,
          f.facing,
          map.theme,
          f.t,
          f.state === "aim",
          f.state === "walk",
          flash,
        );
        art.tie(ctx, f.x, f.y, f.facing);
      },
      zombie: () => {
        art.robot(
          ctx,
          f.x,
          f.y,
          f.facing,
          map.theme,
          f.t,
          f.state === "aim",
          f.state === "walk",
          flash,
        );
        art.undead(ctx, f.x, f.y, f.revived);
      },
      invite: () => art.invite(ctx, f.x, f.y, f.t, flash),
      pager: () => {
        art.drone(ctx, f.x, f.y, map.theme, f.t, flash);
        art.pagerLight(ctx, f.x, f.y, f.t);
      },
    } as const satisfies { [K in FoeLook]: () => void };
    painters[f.look]();
    if (f.named && f.t < 2)
      this.hint({
        text: ROSTERS[this.shift][f.kind].name,
        x: f.x + f.w / 2,
        y: f.y - 10,
        ink: INK.sand,
      });
  }

  // ── The hero ───────────────────────────────────────────────────────────────────────────────
  private heroBox(): Box {
    const h = this.hero.crouch ? 13 : 18;
    return { x: this.hero.x + 4, y: this.hero.feet - h, w: 8, h };
  }

  private floorUnder(x: number, before: number, after: number) {
    for (const p of this.map.platforms) {
      const top = this.gy - p.h;
      if (x >= p.x - 2 && x <= p.x + p.w + 2 && before <= top + 0.5 && after >= top) return top;
    }
    return after >= this.gy ? this.gy : undefined;
  }

  private onLedge(x: number, feet: number) {
    return this.map.platforms.some(
      (p) => feet === this.gy - p.h && x >= p.x - 2 && x <= p.x + p.w + 2,
    );
  }

  // A press waits a moment for the ground (motion.ts); the jump itself starts in updateHero.
  private jump() {
    if (this.hero.dead <= 0) this.jumper.press(this.t);
  }

  // Down and jump on a ledge drops through it; otherwise, a jump.
  // Degraded, one jump in six does not happen, and says so.
  private flakyLeap() {
    if (!this.degraded || Math.random() >= 1 / 6) return this.leap();
    this.notes.push({
      x: this.hero.x + 8,
      y: this.hero.feet - 24,
      text: this.L.flaky,
      t: 0,
      color: INK.rust,
    });
  }

  private leap() {
    const { hero } = this;
    if (hero.ground && this.held.has("down") && this.onLedge(hero.x + 8, hero.feet)) {
      hero.feet += 1; // under the ledge's top: it no longer holds the hero
      hero.ground = false;
      hero.vy = 20;
      this.jumper.fall();
      this.eggs.fire({ kind: "place", map: this.map.id, how: "drop", x: hero.x + 8 });
      return;
    }
    hero.vy = -JUMP.speed;
    hero.ground = false;
    hero.jumped = this.t;
    this.sound.jump();
  }

  private updateHero(dt: number) {
    const { hero, gy, held } = this;
    hero.recoil -= dt;
    hero.flash -= dt;
    hero.slash -= dt;
    hero.inv -= dt;
    hero.cooldown -= dt;
    hero.moving = false;
    if (this.phase === "brief" || this.phase === "clear") {
      hero.feet = gy;
      hero.crouch = false;
      if (this.phase === "brief" && hero.x < 20) {
        hero.x = Math.min(20, hero.x + 46 * dt);
        hero.moving = true;
      }
      hero.angle = this.phase === "clear" ? -Math.PI / 2 : 0;
      return;
    }
    if (hero.dead > 0) {
      hero.dead -= dt;
      hero.vy += GRAVITY * dt;
      hero.feet = Math.min(gy, hero.feet + hero.vy * dt);
      if (hero.dead <= 0) this.respawn();
      return;
    }
    hero.roll -= dt;
    hero.crouch = (hero.ground && held.has("down")) || hero.roll > 0;
    hero.guard = hero.ground && held.has("guard") && hero.dash <= 0 && hero.roll <= 0; // shots from the front glance off
    const dir = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    if (dir && hero.roll <= 0) hero.facing = sideOf(dir);
    if (!dir || hero.guard || hero.crouch) hero.running = false;
    if (hero.roll > 0) hero.x += hero.rollDir * 190 * dt;
    if (dir && !hero.crouch && !hero.guard) {
      const nitted = (this.t < this.slowUntil ? 0.5 : 1) * (this.t < this.caffeineUntil ? 1.4 : 1); // a nit slows, coffee speeds
      hero.x += dir * SPEED * (hero.running ? 1.7 : 1) * nitted * dt;
      hero.moving = true;
      if (hero.running && hero.ground && Math.random() < 0.5)
        this.parts.push({
          x: hero.x + 8 - dir * 6,
          y: hero.feet - 1,
          vx: -dir * 20,
          vy: -10,
          life: 0.3,
          max: 0.3,
          color: this.map.theme.ground.light,
          size: 2,
          grav: 40,
        });
    }
    if (hero.dash > 0) this.dashing(dt);
    this.leaveTrail();
    hero.x = Math.max(this.camX + 2, Math.min(this.camX + this.W - 16, hero.x));
    // The turret and the boss are solid: no walking through them.
    if (this.turret && hero.x > this.turret.x - 14 && hero.x < this.turret.x + 30)
      hero.x = this.turret.x - 14;
    if (this.boss && hero.x > this.boss.x - 12) hero.x = this.boss.x - 12;
    if (hero.ground && hero.feet < gy && !this.onLedge(hero.x + 8, hero.feet)) hero.ground = false;
    this.jumper.ground(hero.ground, this.t);
    if (hero.roll <= 0 && this.jumper.take(this.t, hero.ground)) this.flakyLeap();
    if (!hero.ground) {
      const before = hero.feet;
      hero.vy = Math.min(300, hero.vy + GRAVITY * dt);
      hero.feet += hero.vy * dt;
      const floor = hero.vy >= 0 ? this.floorUnder(hero.x + 8, before, hero.feet) : undefined;
      if (floor !== undefined) {
        [hero.landedAt, hero.impact] = [this.t, hero.vy];
        if (hero.vy > 150) this.dust(hero.x + 8, floor);
        hero.feet = floor;
        hero.vy = 0;
        hero.ground = true;
      }
    }
    // Aim as on a cabinet: up aims up, down in the air aims down, otherwise ahead.
    hero.angle = held.has("up")
      ? -Math.PI / 2
      : held.has("down") && !hero.ground
        ? Math.PI / 2
        : hero.facing === 1
          ? 0
          : Math.PI;
    if (hero.cooldown <= 0 && waiting({ pressed: this.firedEarly, now: this.t })) this.fire(false);
    else if (held.has("fire") || firesAlone(this.settings)) this.fire(true);
  }

  private shoulder(): Pt {
    const { hero } = this;
    const top = hero.feet - (hero.crouch ? HERO.crouchH : HERO.h) + 2;
    const x = hero.facing === 1 ? hero.x + HERO.shoulder.x : hero.x + HERO.w - HERO.shoulder.x;
    return { x, y: top + (hero.crouch ? HERO.crouchShoulder : HERO.shoulder.y) };
  }

  // The closest thing to shoot at, for rockets that home in.
  private nearest(from: Pt): Pt | undefined {
    let best: Pt | undefined,
      d = 220;
    const consider = (x: number, y: number) => {
      const dd = Math.hypot(x - from.x, y - from.y);
      if (dd < d) [best, d] = [{ x, y }, dd];
    };
    for (const e of this.foes) if (e.state !== "fall") consider(e.x + e.w / 2, e.y + e.h / 2);
    if (this.turret) consider(this.turret.x + 18, this.gy - 14);
    if (this.boss) consider(this.boss.x + BOSS.w / 2, this.gy - BOSS.h / 2 - this.boss.hop);
    return best;
  }

  // A press fires once; holding fires on: the pistol slowly, the pickups at their own pace.
  private fire(held: boolean) {
    const { hero } = this;
    if (hero.dead > 0) return;
    if (hero.cooldown > 0 || this.t < this.busyUntil) {
      if (!held) this.firedEarly = this.t; // a fresh press waits for the hero to be ready
      return;
    }
    this.firedEarly = -9;
    if (this.grabOrThrow()) return;
    if (rushes({ running: hero.running, ground: hero.ground, held })) return this.rush();
    const reach: Box = {
      x: hero.facing === 1 ? hero.x + 10 : hero.x - 8,
      y: hero.feet - 18,
      w: 14,
      h: 18,
    };
    const near = this.foes.find(
      (f) => f.state !== "fall" && f.kind !== "drone" && overlap(reach, f),
    );
    if (near) return this.strike(near);
    const cannon = this.loopShot();
    if (cannon === "held") return;
    const w = WEAPONS[hero.weapon];
    const s = this.shoulder();
    const dx = Math.cos(hero.angle),
      dy = Math.sin(hero.angle);
    hero.cooldown = held && hero.weapon === "pistol" ? 0.3 : w.cooldown;
    if (cannon === "cannon") hero.cooldown = this.loopStage()?.build ?? hero.cooldown;
    if (this.t < this.caffeineUntil) hero.cooldown *= 0.6; // caffeinated: a faster trigger finger
    hero.recoil = 0.05;
    hero.flash = 0.05;
    this.here.fired++;
    this.tracker.observe("shot");
    const kind =
      hero.weapon === "spread"
        ? "pellet"
        : hero.weapon === "rocket"
          ? "rocket"
          : hero.weapon === "flame"
            ? "flame"
            : "shot";
    for (let i = 0; i < w.pellets; i++) {
      const a =
        hero.angle +
        (w.pellets > 1
          ? -w.spread + (2 * w.spread * i) / (w.pellets - 1)
          : rand(-w.spread, w.spread));
      this.shots.push({
        kind,
        x: s.x + dx * 11,
        y: s.y + dy * 11,
        vx: Math.cos(a) * w.speed,
        vy: Math.sin(a) * w.speed - (kind === "flame" ? 10 : 0),
        dmg: w.damage,
        life: w.life,
        hits: new Set(),
        bounces: 0,
      });
    }
    if (kind === "pellet") this.sound.pellets();
    else if (kind === "rocket") this.sound.rocket();
    else if (kind === "flame") this.sound.flame();
    else this.sound.shoot(hero.weapon === "rapid");
    if (hero.weapon !== "pistol" && !this.eggs.cheated() && --hero.ammo <= 0) {
      hero.weapon = "pistol";
      hero.ammo = Infinity;
      this.sound.empty();
    }
  }

  private firedEarly = -9; // a press made before the hero was ready, kept for BUFFER.window

  // A blow of the string: jab, jab, launcher.
  private strike(f: Foe) {
    const { hero } = this;
    const index = nextBlow({ last: this.blow.index, since: this.t - this.blow.at });
    const blow = blowAt(index);
    this.blow = { index, at: this.t };
    hero.slash = 0.18;
    hero.reach = blow.reach;
    hero.cooldown = blow.recover;
    this.sound.slash();
    this.hurtFoe(f, blow.damage, true, blow.push);
    if (!blow.lift || f.hp <= 0 || f.kind === "drone") return;
    this.launch(f, blow.lift);
    this.stop = stopFor(this.stop, HITSTOP.heavy);
    this.shake = Math.max(this.shake, 2);
  }

  // A parry: the shot goes back where it came from, faster; foes near stagger; energy for the nerve.
  private guardedAt = -9;
  private parry(h: Hostile) {
    const { hero } = this;
    this.shots.push({
      kind: "shot",
      x: h.x,
      y: h.y,
      vx: hero.facing * PARRY.speed,
      vy: 0,
      dmg: PARRY.damage,
      life: 1.2,
      hits: new Set(),
      bounces: 0,
    });
    for (const f of this.foes)
      if (f.state !== "fall" && Math.abs(f.x + f.w / 2 - (hero.x + 8)) < PARRY.reach)
        f.dazed = Math.max(f.dazed, PARRY.daze);
    this.energy = Math.min(ENERGY.max, this.energy + PARRY.energy);
    this.stop = stopFor(this.stop, HITSTOP.heavy);
    this.guardedAt = -9; // one parry per press
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.parts.push({
        x: h.x,
        y: h.y,
        vx: Math.cos(a) * 90,
        vy: Math.sin(a) * 90,
        life: 0.22,
        max: 0.22,
        color: INK.white,
        size: 1,
        grav: 0,
      });
    }
    this.notes.push({
      x: hero.x + 8,
      y: hero.feet - 30,
      text: this.L.parry,
      t: 0,
      color: INK.gold,
    });
    this.tracker.observe("block");
    this.sound.parry();
  }

  // The run attack: the dash's rush, shorter, and every foe it crosses is knocked off its feet.
  private rushUntil = -9;
  private rush() {
    const { hero } = this;
    hero.running = false;
    hero.dash = RUSH.time;
    hero.dashed = new Set();
    hero.cooldown = RUSH.recover;
    hero.slash = RUSH.time;
    hero.reach = 9;
    this.rushUntil = this.t + RUSH.time;
    this.sound.slash();
  }

  private launch(f: Foe, speed: number) {
    f.lifted = true;
    f.ground = false;
    f.vy = -speed;
    f.dazed = 0;
  }

  // A launched foe flies, falls, and lies dazed a moment where it lands.
  private airborne(f: Foe, dt: number) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    f.x += this.hero.facing * 20 * dt;
    if (f.y + f.h < this.gy) return;
    f.y = this.gy - f.h;
    f.vy = 0;
    [f.lifted, f.ground, f.juggles] = [false, true, 0];
    f.dazed = Math.max(f.dazed, 0.45);
    this.dust(f.x + f.w / 2, this.gy);
    this.sound.thud();
  }

  // Forward twice, quickly: run, as in the brawlers. It lasts while the direction is held.
  private lastTap: { key: Key | ""; at: number } = { key: "", at: -9 };
  private tap(key: Key) {
    if (key !== "left" && key !== "right") return;
    if (this.lastTap.key === key && this.t - this.lastTap.at < 0.28) this.hero.running = true;
    this.lastTap = { key, at: this.t };
  }

  // A key that completes a special move, with energy enough, fires it instead of itself.
  private special(key: Key) {
    const input = inputOf(key, this.hero.facing);
    const move =
      input && this.fighting() && this.hero.dead <= 0
        ? this.combos.press(input, this.t)
        : undefined;
    if (!move || this.energy < move.cost) return false;
    this.energy -= move.cost;
    this.tracker.observe("special");
    this.found.add(move.id);
    this.perform(move);
    return true;
  }

  private perform(move: Move) {
    const { L } = this;
    this.banners.push({ title: L[move.id], t: 0, dur: 1.2 });
    this.say(L[move.id]);
    this.shake = Math.max(this.shake, 3);
    if (move.id === "force") this.eggs.fire({ kind: "code", code: "force", screen: "fight" });
    const moves = {
      dash: () => this.dashMove(),
      rollback: () => this.rollMove(),
      blast: () => this.blastMove(),
      strike: () => this.strikeMove(),
      force: () => this.forceMove(),
      revert: () => this.revertMove(),
    } as const satisfies { [K in Move["id"]]: () => void };
    moves[move.id]();
  }

  private dashMove() {
    const { hero } = this;
    hero.dash = 0.28;
    hero.dashed = new Set();
    hero.inv = Math.max(hero.inv, 0.45);
    this.sound.slash();
  }

  // A roll away, low and untouchable, still facing the threat.
  private rollMove() {
    const { hero } = this;
    const held = (this.held.has("right") ? 1 : 0) - (this.held.has("left") ? 1 : 0);
    hero.rollDir = sideOf(held || -hero.facing);
    hero.facing = sideOf(-hero.rollDir);
    hero.roll = 0.34;
    hero.inv = Math.max(hero.inv, 0.42);
    hero.running = false;
    this.sound.jump();
  }

  private blastMove() {
    const f = this.hero.facing;
    const s = this.shoulder();
    this.shots.push({
      kind: "wave",
      x: s.x + f * 10,
      y: s.y,
      vx: f * 230,
      vy: 0,
      dmg: 5,
      life: 1.4,
      hits: new Set(),
      bounces: 0,
    });
    this.sound.pellets();
    this.sound.charge();
  }

  // Bombs rain ahead, one after another.
  private strikeMove() {
    const { hero } = this;
    const f = hero.facing;
    for (let i = 0; i < 5; i++)
      this.shots.push({
        kind: "bomb",
        x: hero.x + 8 + f * (34 + i * 26),
        y: -12 - i * 14,
        vx: 0,
        vy: 60,
        dmg: 7,
        life: 4,
        hits: new Set(),
        bounces: 1,
      });
    this.sound.warn();
  }

  // git push --force: a shoulder charge that shoves every foe in sight back, whatever was there.
  private forceMove() {
    const { hero } = this;
    hero.dash = 0.18;
    hero.dashed = new Set();
    hero.inv = Math.max(hero.inv, 0.4);
    for (const f of this.foes.filter(
      (foe) => foe.state !== "fall" && foe.x > this.camX && foe.x < this.camX + this.W,
    )) {
      f.x += hero.facing * 60;
      f.dazed = Math.max(f.dazed, 0.6);
      this.hurtFoe(f, 2, false);
    }
    this.shake = 6;
    this.sound.boom(true);
  }

  // git revert: an uppercut that undoes what was coming: shots near, a beam about to fire.
  private revertMove() {
    const { hero } = this;
    const cx = hero.x + 8;
    const near = (x: number) => Math.abs(x - cx) < 60;
    const undone = this.hostiles.filter((h) => near(h.x)).length;
    this.hostiles = this.hostiles.filter((h) => !near(h.x));
    this.sweep = undefined;
    for (const f of this.foes.filter(
      (foe) => foe.state !== "fall" && Math.abs(foe.x + foe.w / 2 - cx) < 30,
    )) {
      f.vy = -160;
      f.ground = false;
      this.hurtFoe(f, 4, true);
    }
    hero.vy = -120;
    hero.ground = false;
    hero.inv = Math.max(hero.inv, 0.5);
    if (undone)
      this.notes.push({
        x: cx,
        y: hero.feet - 28,
        text: `${this.L.reverted} X${undone}`,
        t: 0,
        color: INK.goldLight,
      });
    this.sound.slash();
  }

  // The dash: a rush forward, untouchable, cutting through all it crosses.
  private dashing(dt: number) {
    const { hero } = this;
    hero.dash -= dt;
    hero.x += hero.facing * 260 * dt;
    const path: Box = { x: hero.x - 2, y: hero.feet - 18, w: 20, h: 18 };
    for (const f of [...this.foes])
      if (!hero.dashed.has(f) && f.state !== "fall" && overlap(path, f)) {
        hero.dashed.add(f);
        this.hurtFoe(f, 4, true);
        if (this.t < this.rushUntil && f.hp > 0 && f.kind !== "drone") this.launch(f, RUSH.lift);
      }
    this.parts.push({
      x: hero.x + 8 - hero.facing * 8,
      y: hero.feet - rand(2, 16),
      vx: -hero.facing * 40,
      vy: 0,
      life: 0.25,
      max: 0.25,
      color: INK.goldLight,
      size: 2,
      grav: 0,
    });
  }

  private throwBomb() {
    const { hero } = this;
    if (hero.dead > 0 || hero.bombs <= 0) return;
    hero.bombs--;
    const s = this.shoulder();
    this.shots.push({
      kind: "bomb",
      x: s.x,
      y: s.y - 2,
      vx: hero.facing * 100,
      vy: -150,
      dmg: 9,
      life: 2,
      hits: new Set(),
      bounces: 0,
    });
    this.sound.toss();
  }

  private kill() {
    const { hero } = this;
    if (hero.dead > 0 || hero.inv > 0 || this.phase === "fall") return;
    if (this.shield > 0) return this.shieldTakesIt();
    this.haptics.buzz(HAPTICS.death);
    hero.dead = 1.5;
    hero.vy = -120;
    this.here.deaths++;
    this.chain = 0;
    this.tracker.observe("death");
    this.heat = afterDeath(this.heat, this.band().floor);
    // Stuck in one spot: the game helps (director.ts, mercyOf).
    this.mercy = mercyOf(
      this.spots.die(spotOf(this.lockAt === undefined ? undefined : this.lockId, this.camX)),
    );
    if (this.mercy.calm) this.heat = this.band().floor;
    this.stop = stopFor(this.stop, HITSTOP.heavy);
    this.sound.death();
    this.shake = 6;
    this.burst(hero.x + 8, hero.feet - 9, 18, ["#8e949e", "#263a66", "#f1bf91", INK.soot], 110);
    this.boomAt(hero.x + 8, hero.feet - 9, 10, 0.5);
  }

  private respawn() {
    if (this.lives <= 0) {
      this.go("continue");
      this.countdown = 9.99;
      this.held.clear();
      this.sound.music(undefined);
      this.say(`${this.L.continue} 9`);
      return;
    }
    this.lives--;
    this.spawnHero();
    this.say(`${this.L.down} ${this.lives + 1} ${this.L.livesLeft}.`);
  }

  // Assist's shield: the hit lands on it instead, and the hero gets a breath.
  private shieldTakesIt() {
    const { hero } = this;
    this.shield--;
    hero.inv = Math.max(hero.inv, 1.2);
    this.sound.parry();
    this.eggs.did("shield", { x: hero.x + 8, y: hero.feet - 30 });
    this.burst(hero.x + 8, hero.feet - 9, 10, [INK.goldLight, "#ffffff"], 70);
  }

  // A respawn is a checkpoint: the tier says how long the hero is safe and whether the weapon in
  // hand survived the death; a player stuck in one spot gets longer still (mercyOf).
  private spawnHero() {
    this.checkpoint();
    const { hero, hand } = this;
    Object.assign(hero, {
      x: this.landing(hand.safe + this.mercy.safe),
      feet: -10,
      vy: 0,
      ground: false,
      weapon: hand.keepWeapon ? hero.weapon : "pistol",
      ammo: hand.keepWeapon ? hero.ammo : Infinity,
      bombs: 10,
      inv: hand.safe + this.mercy.safe,
      dead: 0,
      dash: 0,
      roll: 0,
    });
    this.jumper = new Jumper();
    if (this.mercy.supply) this.supplyDrop();
    this.mercy = mercyOf(0);
  }

  // Clear of the foes that kill by coming close, the ones on stage and the ones about to enter,
  // and short of the turret or the boss (ground.ts, landingOf).
  private landing(safe: number) {
    const { camX, W, t } = this;
    const pace = { bug: 28 * this.tune().bug, drone: 40, robot: 0 }; // a robot keeps its distance
    const coming = [
      ...this.foes.map((f) => ({ kind: f.kind, x: f.x + f.w / 2 - 8, after: 0 })),
      ...this.queue.flatMap(({ spawn: kind, from, at }) =>
        kind ? [{ kind, x: from === "left" ? camX - 16 : camX + W, after: at - t }] : [],
      ),
    ];
    const solid = Math.min(this.turret?.x ?? Infinity, this.boss?.x ?? Infinity);
    return landingOf({
      left: camX + 24,
      right: Math.min(camX + W - 56, solid - 40),
      threats: coming.map((c) => ({ x: c.x, reach: pace[c.kind] * Math.max(0, safe - c.after) })),
    });
  }

  // A weapon from the map's loot, falling within reach of where the hero comes back. It holds no skill.
  private supplyDrop() {
    this.drop("weapon", { x: this.hero.x + 16, y: -14, vy: 0 });
    this.banners.push({ title: this.L.supply, t: 0, dur: 1.4 });
    this.say(this.L.supply);
  }

  // Something falls where it was earned: a supply, a mate's gift, an egg's. A weapon is one of
  // the map's loot.
  private drop(kind: Loot, at: { x: number; y: number; vy?: number; floor?: number }) {
    const loot = this.map.loot;
    const weapon = loot.at(Math.floor(Math.random() * loot.length)) ?? "rapid";
    const { x, y, vy = -80, floor = this.gy - 9 } = at;
    this.items.push({
      kind,
      weapon: kind === "weapon" ? weapon : undefined,
      x,
      y,
      vy,
      t: 0,
      floor,
    });
  }

  private carryOn() {
    this.continues++;
    this.ledger.owe({ reason: "hotfix", amount: 1, stage: this.stage });
    this.banners.push({ title: this.L.hotfix, t: 0, dur: 2 });
    this.lives = 2;
    this.go("play");
    this.spawnHero();
    this.sound.music(this.map.music, Boolean(this.boss));
    this.say(`${this.L.credits} ${this.continues}.`);
  }

  // ── What can be hit ────────────────────────────────────────────────────────────────────────
  private hitAt(b: Box): object | undefined {
    const foe = this.foes.find((f) => f.state !== "fall" && overlap(b, f));
    if (foe) return foe;
    const crate = this.crates.find((c) =>
      overlap(b, { x: c.x - 3, y: c.y - (c.floor < 0 ? 10 : 0), w: 18, h: c.floor < 0 ? 21 : 11 }),
    );
    if (crate) return crate;
    const mate = this.mates.find(
      (m) => m.state === "bound" && overlap(b, { x: m.x, y: m.feet - 12, w: 12, h: 12 }),
    );
    if (mate) return mate;
    if (this.turret && overlap(b, { x: this.turret.x, y: this.gy - 22, w: 36, h: 22 }))
      return this.turret;
    const boss = this.boss;
    this.targetsNow = boss && boss.state !== "drop" ? (this.mechanic?.targets() ?? []) : [];
    const weak = this.targetsNow.find((t) => overlap(b, t.box));
    if (weak) return weak;
    if (
      boss &&
      boss.state !== "drop" &&
      overlap(b, { x: boss.x, y: this.gy - BOSS.h - boss.hop, w: BOSS.w, h: BOSS.h })
    )
      return boss;
    return undefined;
  }

  private damage(target: object, dmg: number, at: Pt) {
    const foe = this.foes.find((f) => f === target);
    if (foe) return this.hurtFoe(foe, dmg, false);
    const crate = this.crates.find((c) => c === target);
    if (crate) return this.openCrate(crate);
    const mate = this.mates.find((m) => m === target);
    if (mate) return this.freeMate(mate);
    const tu = this.turret;
    if (tu && target === tu) {
      tu.hp -= dmg;
      tu.flash = 0.05;
      this.burst(at.x, at.y, 4, [INK.goldLight, INK.stoneLight], 80, sideOf(at.x - this.hero.x));
      if (tu.hp <= 0) this.turretDown();
      return;
    }
    const weak = this.targetsNow.find((t) => t === target);
    if (weak) {
      weak.hit({ damage: dmg, blast: this.blasting });
      this.burst(at.x, at.y, 4, [INK.goldLight, INK.gold], 80, sideOf(at.x - this.hero.x));
      this.sound.hit();
      return this.bossFallen();
    }
    const b = this.boss;
    if (b && target === b) {
      this.mechanic?.body({ damage: dmg, at, blast: this.blasting }); // every boss has one
      b.flash = 0.05;
      this.score += Math.round(dmg * POINTS.bossHit);
      this.burst(
        at.x,
        at.y,
        4,
        [INK.goldLight, ...this.map.theme.debris.slice(0, 2)],
        80,
        sideOf(at.x - this.hero.x),
      );
      this.sound.hit();
      this.bossFallen();
    }
  }

  private hurtFoe(f: Foe, dmg: number, melee: boolean, push = 12) {
    f.hp -= dmg;
    f.flash = 0.06;
    if (melee) this.countHit();
    // Hit in the air: it pops back up, less each time, and the hit counter keeps going.
    if (f.lifted && f.hp > 0) {
      const pop = popOf({ juggles: f.juggles, melee });
      if (pop) [f.vy, f.juggles] = [-pop, f.juggles + 1];
      if (!melee) this.countHit();
    }
    const away = sideOf(f.x + f.w / 2 - (this.hero.x + 8));
    this.burst(
      f.x + f.w / 2 - away * 3,
      f.y + f.h / 2,
      melee ? 6 : 3,
      [INK.white, INK.goldLight, INK.gold],
      melee ? 110 : 80,
      away,
    );
    // A blow at close quarters knocks the foe back; a robot staggers.
    if (melee && f.kind !== "drone") {
      f.x += this.hero.facing * push;
      if (f.kind === "robot") [f.state, f.timer] = ["walk", Math.max(f.timer, 0.6)];
    }
    if (f.hp > 0) return;
    // A zombie process gets back up once; only an explosion is a kill -9.
    if (f.trait === "undead" && !f.revived && !this.blasting) {
      f.revived = true;
      f.hp = 2;
      this.eggs.did("zombie", { x: f.x + f.w / 2, y: f.y - 12 });
      this.notes.push({
        x: f.x + f.w / 2,
        y: f.y - 4,
        text: this.L.killNine,
        t: 0,
        color: INK.rust,
      });
      return;
    }
    const base = FOES[f.kind].points;
    this.haptics.buzz(this.chain >= 2 ? HAPTICS.combo(multiplierOf(this.chain + 1)) : HAPTICS.kill);
    this.stop = stopFor(
      this.stop,
      f.kind === "bug" ? HITSTOP.kill : HITSTOP.heavy * (melee ? 1.3 : 1),
    );
    this.chain = chainAfter(this.chain, this.t - this.lastKill);
    if (this.chain >= 2) this.sound.chain(this.chain);
    this.here.bestChain = Math.max(this.here.bestChain, this.chain);
    this.lastKill = this.t;
    const boost = this.t < this.boostUntil ? 2 : 1; // a fixed incident: double points for a while
    const mult = multiplierOf(this.chain) * (melee ? POINTS.melee : 1) * boost;
    this.score += base * mult;
    this.kills++;
    this.tracker.observe("kill");
    this.energy = Math.min(ENERGY.max, this.energy + ENERGY.perKill);
    this.notes.push({
      x: f.x + f.w / 2,
      y: f.y - 4,
      text: mult > 1 ? `${base * mult} X${mult}` : String(base),
      t: 0,
      color: mult > 1 ? INK.gold : INK.goldLight,
      ambient: true,
    });
    if (f.kind === "drone") {
      f.state = "fall";
      f.vy = -40;
      this.sound.hit();
      return;
    }
    this.foes = this.foes.filter((o) => o !== f);
    if (f.kind === "bug") {
      this.burst(f.x + 5, f.y + 3, 10, [...this.map.theme.bug, INK.soot], 70);
      this.sound.squash();
    } else {
      this.burst(f.x + 7, f.y + 8, 16, [...this.map.theme.robot, INK.soot, INK.ember], 110);
      this.boomAt(f.x + 7, f.y + 8, 8, 0.45);
      this.sound.boom();
    }
  }

  private countHit() {
    const count = hitsAfter({ hits: this.hits.count, since: this.t - this.hits.at });
    this.hits = { count, at: this.t };
  }

  private openCrate(c: Crate) {
    this.crates = this.crates.filter((o) => o !== c);
    this.score += POINTS.crate;
    this.burst(c.x + 6, c.y + 5, 16, [INK.khaki, "#d29a55", "#8a5a2b", INK.soot], 90);
    this.boomAt(c.x + 6, c.y + 5, 7, 0.35);
    if (c.stencil) this.eggs.fire({ kind: "crate", stencil: c.stencil, at: { x: c.x, y: c.y } });
    // What falls out carries the skill; an empty crate with no skill leaves only its points.
    if (c.holds !== "nothing" || c.p)
      this.items.push({
        kind: c.holds,
        p: c.p,
        weapon: c.weapon,
        x: c.x + 1,
        y: c.y,
        vy: -90,
        t: 0,
        floor: c.floor < 0 ? this.gy - 9 : c.floor + 1,
      });
    this.sound.crate();
  }

  private freeMate(m: Mate) {
    m.state = "free";
    m.t = 0;
    this.freed++;
    this.here.freed++;
    this.score += POINTS.mate;
    this.sound.free();
    this.notes.push({ x: m.x + 6, y: m.feet - 22, text: "1000", t: 0, color: INK.goldLight });
    this.eggs.did("mate", { x: m.x + 6, y: m.feet - 32 }, this.freed);
  }

  // A pickup gives what it holds, then the skill it carries, if any: the card names both.
  private collect(it: Item) {
    this.items = this.items.filter((o) => o !== it);
    const given = this.take(it);
    if (it.p) {
      this.got.push(it.p);
      return this.showCard(it.p, given);
    }
    if (given) this.banners.push({ title: given, t: 0, dur: 1.6 });
  }
  // What a pickup gives, and the words for it. Nothing says nothing.
  private take(it: Item) {
    const { hero, L } = this;
    switch (it.kind) {
      case "bombs":
        hero.bombs += 5;
        this.sound.pickup();
        return L.moreBombs;
      case "life":
        this.lives++;
        this.sound.oneUp();
        this.say(L.oneUp);
        return L.oneUp;
      case "nothing":
        return undefined;
      default: {
        const weapon = it.weapon ?? "rapid";
        hero.weapon = weapon;
        hero.ammo = WEAPONS[weapon].ammo;
        this.score += POINTS.weapon;
        this.sound.pickup();
        return `${L[weapon === "pistol" ? "rapid" : weapon]}!`;
      }
    }
  }

  private fact(p: Pickup, spoken = false) {
    const to = p.to === null ? this.L.now : p.to === p.from ? "" : String(p.to);
    const years = to
      ? `${p.from}${spoken ? "–" : "-"}${spoken ? to.toLowerCase() : to}`
      : String(p.from);
    return `${years} · ${p.places.join(", ")}`;
  }

  // ── Foes ───────────────────────────────────────────────────────────────────────────────────
  private updateFoes(dt: number) {
    const { hero, gy } = this;
    const tune = this.tune();
    const hb = this.heroBox();
    const hx = hero.x + 8;
    let aiming = this.foes.filter((f) => f.state === "aim").length;
    for (const f of this.foes) {
      f.t += dt;
      f.flash -= dt;
      const dx = hx - (f.x + f.w / 2);
      if (f.lifted) {
        this.airborne(f, dt);
        continue;
      }
      if (f.dazed > 0 && f.state !== "fall") {
        f.dazed -= dt;
        continue;
      }
      if (f.state === "fall") {
        f.vy += 300 * dt;
        f.y += f.vy * dt;
        if (f.y + f.h >= gy) {
          f.hp = -99;
          this.boomAt(f.x + 7, gy - 4, 9, 0.45);
          this.burst(f.x + 7, gy - 3, 12, [...this.map.theme.robot, INK.ember], 90);
          this.sound.boom();
        }
        continue;
      }
      if (f.kind === "bug") {
        f.facing = dx < 0 ? -1 : 1;
        f.x += f.facing * 28 * tune.bug * (this.boss && this.boss.phase >= 3 ? 1.25 : 1) * dt;
        // A race condition is in two places at once: every so often, it is in the other one.
        if (f.trait === "blink" && Math.floor(f.t / 0.7) !== Math.floor((f.t - dt) / 0.7))
          f.x += rand(-12, 12);
        if (f.ground && !f.hopped && Math.abs(dx) < 36 && Math.random() < dt * 2) {
          f.vy = -130;
          f.ground = false;
          f.hopped = true;
        }
        if (!f.ground) {
          f.vy += GRAVITY * dt;
          f.y += f.vy * dt;
          if (f.y + f.h >= gy) {
            f.y = gy - f.h;
            f.ground = true;
          }
        }
        if (hero.dead <= 0 && overlap(hb, f)) this.kill();
      } else if (f.kind === "robot") {
        f.facing = dx < 0 ? -1 : 1;
        const dist = Math.abs(dx);
        const inView = f.x > this.camX - 4 && f.x < this.camX + this.W - 10;
        f.timer -= dt;
        if (f.state === "walk") {
          f.x += f.facing * (dist > 110 ? 1 : dist < 55 ? -1 : 0) * 30 * dt;
          // Only so many take aim at once: the others wait their turn.
          if (f.timer <= 0 && inView && hero.dead <= 0) {
            if (aiming < tune.shooters) {
              [f.state, f.timer] = ["aim", tune.warn];
              aiming++;
              if (f.facing === hero.facing) this.eggs.did("spotted", { x: f.x + f.w / 2, y: f.y });
            } else f.timer = rand(0.2, 0.5);
          }
        } else if (f.timer <= 0) {
          const from = { x: f.facing === 1 ? f.x + 17 : f.x - 3, y: f.y + 9 };
          if (Math.random() < 0.25) this.lob(from, { x: hx, y: gy }, "shell", 1);
          else this.aimAt(from, 125 * tune.bullet);
          this.sound.enemyShot();
          [f.state, f.timer] = ["walk", rand(1.3, 2.1) / tune.fire];
        }
      } else {
        const cruise = gy - 58 + Math.sin(f.t * 2 + f.x * 0.01) * 8;
        const pace = f.trait === "fast" ? 1.6 : 1; // the 3 a.m. pager does not wait
        f.y += Math.sign(cruise - f.y) * Math.min(Math.abs(cruise - f.y), 50 * pace * dt);
        f.x += Math.sign(dx) * Math.min(Math.abs(dx), 40 * pace * dt);
        f.timer -= dt;
        if (Math.abs(dx) < 12 && f.timer <= 0) {
          const drop = f.trait === "busy" ? "invite" : "bomb";
          this.hostiles.push({ kind: drop, x: f.x + 6, y: f.y + 6, vx: 0, vy: 10, grav: 300 });
          f.timer = 1.7 / tune.fire;
        }
      }
    }
    this.bringBackStranded(dt);
    this.foes = this.foes.filter(
      (f) => f.hp > -99 && f.x > this.camX - 80 && f.x < this.camX + this.W + 80,
    );
  }

  // A locked wave never waits on a foe the hero cannot reach: one out of reach too long walks back in.
  private bringBackStranded(dt: number) {
    if (this.lockAt === undefined) return;
    const reach = { left: this.camX + 4, right: this.camX + this.W - 4, top: 0, bottom: this.gy };
    for (const foe of this.foes.filter((f) => f.lock === this.lockId && f.state !== "fall")) {
      const inReach =
        foe.x >= reach.left &&
        foe.x + foe.w <= reach.right &&
        foe.y >= reach.top &&
        foe.y + foe.h <= reach.bottom + 1;
      foe.away = inReach ? 0 : foe.away + dt;
      if (foe.away < STRANDED) continue;
      foe.x = keptInLock({ x: foe.x, width: foe.w, ...reach });
      if (foe.kind !== "drone") foe.y = this.gy - foe.h;
      foe.away = 0;
    }
  }

  // A shot straight at the hero, at their waist, or lower when they crouch.
  private aimAt(from: Pt, speed: number) {
    const tx = this.hero.x + 8 - from.x,
      ty = this.hero.feet - (this.hero.crouch ? 6 : 11) - from.y;
    // At ease, the aim strays a little: standing still is not always a hit.
    const j = this.tune().jitter;
    const a = Math.atan2(ty, tx) + rand(-j, j);
    this.hints = cue(this.hints, "shot", this.lesson(this.hero.x)); // the first shot teaches the guard
    this.hostiles.push({
      kind: "bullet",
      x: from.x,
      y: from.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      grav: 0,
    });
  }

  // A projectile thrown in an arc to land at `to` in `T` seconds.
  private lob(from: Pt, to: Pt, kind: Hostile["kind"], T: number) {
    const g = 260;
    this.hostiles.push({
      kind,
      x: from.x,
      y: from.y,
      vx: (to.x - from.x) / T,
      vy: (to.y - from.y) / T - 0.5 * g * T,
      grav: g,
    });
  }

  private updateTurret(dt: number) {
    const tu = this.turret;
    if (!tu) return;
    tu.flash -= dt;
    if (tu.x > this.camX + this.W - 20) return;
    tu.t += dt;
    const tune = this.tune();
    if (tu.telegraph > 0) {
      tu.telegraph -= dt;
      if (tu.telegraph <= 0) {
        if (tu.mode === "shell") {
          this.lob(
            { x: tu.x + 10, y: this.gy - 26 },
            { x: this.hero.x + 8 + rand(-8, 8), y: this.gy },
            "shell",
            1.15,
          );
          this.sound.thud();
        } else tu.burst = 3;
      }
    }
    if (tu.burst > 0 && tu.t > tu.next - 1) {
      tu.burst--;
      tu.next = tu.t + 1.12;
      this.aimAt({ x: tu.x + 6, y: this.gy - 22 }, 150 * tune.bullet);
      this.sound.enemyShot();
    }
    if (tu.t > tu.next && tu.telegraph <= 0 && tu.burst <= 0) {
      tu.mode = tu.mode === "shell" ? "burst" : "shell";
      tu.telegraph = tune.warn;
      tu.next = tu.t + 2.3 / tune.fire;
    }
  }

  private turretDown() {
    const tu = this.turret;
    if (!tu) return;
    this.turret = undefined;
    this.score += POINTS.turret;
    this.shake = 6;
    this.stop = stopFor(this.stop, HITSTOP.boss);
    for (let i = 0; i < 4; i++)
      window.setTimeout(
        () => this.boomAt(tu.x + rand(4, 32), this.gy - rand(4, 20), rand(8, 12), 0.6),
        i * 120,
      );
    this.sound.boom(true);
    this.burst(tu.x + 18, this.gy - 12, 26, [...this.map.theme.robot, INK.ember, INK.gold], 130);
    this.placeCrate(tu.x + 2, -16, true);
    this.placeCrate(tu.x + 24, -40, true);
    this.notes.push({ x: tu.x + 18, y: this.gy - 30, text: "5000", t: 0, color: INK.gold });
  }

  // ── The boss ───────────────────────────────────────────────────────────────────────────────
  private bossIn() {
    this.go("play");
    this.boss = {
      x: this.map.length - BOSS.w - 10,
      hop: 160,
      vy: 1,
      hp: toughen(this.map.boss.hp, this.tune().boss),
      phase: 1,
      state: "drop",
      t: 0,
      flash: 0,
      count: 0,
      crateGiven: false,
      max: 1,
      last: undefined,
    };
    this.boss.max = this.boss.hp;
    this.mechanic = mechanicOf({
      spec: this.map.boss.mechanic,
      arena: this.arena(),
      scale: this.boss.max / this.map.boss.hp,
    });
    const parts = this.mechanic.health();
    if (parts !== undefined) [this.boss.hp, this.boss.max] = [parts, parts];
    this.banners.push({ title: this.L[HINTS[this.map.boss.mechanic.kind]], t: 0, dur: 2.6 });
    this.sound.music(this.map.music, true);
    this.say(this.map.boss.name);
  }

  private updateBoss(dt: number) {
    const b = this.boss;
    if (this.phase === "fall") {
      // The finale: the boss caves in on itself before it bursts (drawVortex).
      const since = this.pt - VORTEX_AT;
      if (b && since >= 0 && since - dt < 0) this.sound.charge();
      if (b && since > 0 && beatOf(since).beat === "pull")
        this.shake = Math.max(this.shake, 1 + since * 2);
      if (b && this.pt < VORTEX_AT && Math.random() < dt * 10) {
        this.boomAt(b.x + rand(4, BOSS.w - 4), this.gy - rand(4, BOSS.h - 4), rand(7, 12), 0.55);
        this.shake = Math.max(this.shake, 3);
        this.sound.boom();
      }
      if (b && this.pt >= 1.5) this.split(b);
      return;
    }
    if (!b) return;
    b.t += dt;
    b.flash -= dt;
    if (b.state !== "drop") this.mechanic?.update(dt);
    const { gy } = this;
    const spec = this.map.boss;
    const phase = spec.phases.reduce((n, p, i) => (b.hp / b.max <= p.below ? i + 1 : n), 1);
    const stage = spec.phases.at(phase - 1) ?? spec.phases.at(0);
    if (phase > b.phase && b.state !== "drop") {
      [b.phase, b.state, b.t] = [phase, "roar", 0];
      this.sweep = undefined;
      this.sound.roar();
      this.shake = 8;
      this.stop = stopFor(this.stop, HITSTOP.boss);
      this.banners.push({ title: this.L.enraged, t: 0, dur: 1.4 });
      this.say(this.L.enraged);
      if (!b.crateGiven) {
        b.crateGiven = true;
        this.placeCrate(this.camX + this.W * 0.3, -16, true);
      }
    }
    const rest = () => ([b.state, b.t] = ["idle", 0]);
    const shock = () => {
      this.sound.thud();
      this.shake = Math.max(this.shake, 6);
      const speed = 110 + phase * 20;
      this.waves.push({ x: b.x - 2, speed });
      if (phase >= 3)
        window.setTimeout(
          () => this.boss && this.waves.push({ x: b.x - 2, speed: speed * 0.7 }),
          450,
        );
      for (let i = 0; i < 10; i++)
        this.parts.push({
          x: b.x + rand(0, BOSS.w),
          y: gy - 1,
          vx: rand(-40, 40),
          vy: rand(-40, -10),
          life: 0.5,
          max: 0.5,
          color: this.map.theme.ground.light,
          size: 2,
          grav: 60,
        });
    };
    switch (b.state) {
      case "drop":
      case "hop":
        b.vy += 300 * dt;
        b.hop = Math.max(0, b.hop - b.vy * dt);
        if (b.hop === 0) {
          b.vy = 0;
          shock();
          rest();
        }
        break;
      case "roar":
        if (b.t > 1.2) rest();
        break;
      case "idle":
        if (stage && b.t > this.restFor(stage.rest)) {
          const pick =
            nextAttack(stage.attacks, b.last, this.tune().repeat, Math.random()) ?? "hop";
          [b.state, b.t, b.count, b.last] = [pick, 0, 0, pick];
          if (pick === "hop") [b.vy, b.hop] = [-(115 + phase * 10), 0.01];
          if (pick === "sweepLow" || pick === "sweepHigh") {
            this.sweep = {
              y: pick === "sweepLow" ? gy - 16 : gy - 29,
              // Low or high is a choice: the telegraph never shorter than the tier's choice warn.
              charge: Math.max(this.tune().choice, 0.95 - phase * 0.05 - (this.heat - 1) * 0.2),
              fire: 0.55,
              t: 0,
            };
            this.sound.charge();
          }
        }
        break;
      case "volley": {
        const n = 2 + phase;
        if (b.count < n && b.t > 0.5 + b.count * 0.16) {
          b.count++;
          this.lob(
            { x: b.x + 10, y: gy - BOSS.h + 25 },
            { x: this.hero.x + 8 + rand(-28, 28), y: gy },
            "brick",
            rand(0.9, 1.3),
          );
          this.sound.toss();
        }
        if (b.count >= n && b.t > 0.6 + n * 0.16) rest();
        break;
      }
      case "sweepLow":
      case "sweepHigh":
        if (!this.sweep) rest();
        break;
      case "spawn":
        if (b.count < 2 && b.t > 0.3 + b.count * 0.4) {
          b.count++;
          this.foes.push({
            kind: "bug",
            x: b.x - 6,
            y: gy - 6,
            vy: -60,
            w: 10,
            h: 6,
            hp: 1,
            t: 0,
            flash: 0,
            facing: -1,
            state: "walk",
            timer: 0,
            ground: false,
            lock: -1,
            hopped: true,
            away: 0,
            dazed: 0,
            lifted: false,
            juggles: 0,
            ...this.skinOf("bug"),
          });
        }
        if (b.t > 1.2) rest();
        break;
    }
    // The beam: a warning line, then the fire. Crouch under the low one, stay down for the high.
    const sw = this.sweep;
    if (sw) {
      sw.t += dt;
      if (sw.t > sw.charge + sw.fire) this.sweep = undefined;
      else if (sw.t > sw.charge) {
        const hb = this.heroBox();
        if (hb.y < sw.y + 2 && hb.y + hb.h > sw.y - 2 && hb.x < b.x) this.kill();
      }
    }
    if (overlap(this.heroBox(), { x: b.x + 2, y: gy - BOSS.h - b.hop, w: BOSS.w - 4, h: BOSS.h }))
      this.kill();
  }

  private bossDown() {
    this.haptics.buzz(HAPTICS.bossDown);
    this.go("fall");
    this.stop = stopFor(this.stop, HITSTOP.boss);
    this.score += POINTS.boss;
    this.sweep = undefined;
    this.waves = [];
    this.hostiles = [];
    this.sound.music(undefined);
    this.foes.forEach((f) => this.burst(f.x + 5, f.y + 3, 6, [INK.soot, INK.ember]));
    this.foes = [];
  }

  private split(b: Boss) {
    const cx = b.x + BOSS.w / 2,
      cy = this.gy - BOSS.h / 2;
    this.boomAt(cx, cy, 24, 1.1);
    for (const [i, [dx, dy]] of (
      [
        [-14, -12],
        [14, -6],
        [-8, 12],
        [12, 14],
      ] as const
    ).entries())
      window.setTimeout(() => this.boomAt(cx + dx, cy + dy, 13, 0.7), 90 * (i + 1));
    this.burst(cx, cy, 30, [...this.map.theme.debris, INK.gold], 140);
    const colors = this.map.theme.debris;
    for (let i = 0; i < 12; i++)
      this.cubes.push({
        x: cx - 3 + rand(-10, 10),
        y: cy + rand(-14, 14),
        vx: rand(-110, 50),
        vy: rand(-170, -60),
        color: colors.at(i % colors.length) ?? INK.violet,
      });
    this.banners.push({ title: this.map.boss.split, t: 0, dur: 2.6 });
    this.rings.push({ x: cx, y: cy, t: 0 });
    this.shake = 8;
    this.sound.boom(true);
    this.say(this.map.boss.split);
    this.boss = undefined;
  }

  // ── Shots, hostile fire, things on the ground ─────────────────────────────────────────────
  private updateShots(dt: number) {
    const { gy } = this;
    for (const s of this.shots) {
      s.life -= dt;
      if (s.kind === "rocket") {
        const target = this.nearest(s);
        if (target) {
          const now = Math.atan2(s.vy, s.vx);
          const want = Math.atan2(target.y - s.y, target.x - s.x);
          const a =
            now +
            Math.max(
              -4 * dt,
              Math.min(4 * dt, Math.atan2(Math.sin(want - now), Math.cos(want - now))),
            );
          const v = Math.min(260, Math.hypot(s.vx, s.vy) + 200 * dt);
          [s.vx, s.vy] = [Math.cos(a) * v, Math.sin(a) * v];
        }
        if (Math.random() < 0.6)
          this.parts.push({
            x: s.x,
            y: s.y,
            vx: rand(-8, 8),
            vy: rand(-8, 8),
            life: 0.3,
            max: 0.3,
            color: INK.stoneLight,
            size: 1,
            grav: 0,
          });
      }
      if (s.kind === "bomb" || s.kind === "prop") s.vy += 420 * dt;
      if (s.kind === "flame") s.vy -= 30 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const size = s.kind === "flame" ? 4 : s.kind === "wave" ? 9 : 2;
      const hit = this.hitAt({ x: s.x - size / 2, y: s.y - size / 2, w: size, h: size });
      if (s.kind === "prop") {
        this.flyProp(s, hit);
        continue;
      }
      if (s.kind === "bomb") {
        if (s.y >= gy - 1 && !hit && s.bounces === 0)
          [s.y, s.vy, s.vx, s.bounces] = [gy - 1, s.vy * -0.35, s.vx * 0.6, 1];
        else if (hit || s.y >= gy - 1 || s.life <= 0) {
          this.blast(s.x, Math.min(s.y, gy - 2), 22, s.dmg);
          s.life = 0;
        }
        continue;
      }
      if (hit && !s.hits.has(hit)) {
        s.hits.add(hit);
        this.here.landed++;
        this.tracker.observe("hit");
        this.damage(hit, s.dmg, s);
        // A hit robot is pushed back a little, and a drone nudged.
        const foe = this.foes.find((f) => f === hit);
        if (foe && foe.kind !== "bug") foe.x += Math.sign(s.vx) * (s.kind === "shot" ? 0.8 : 2);
        if (s.kind === "rocket") this.blast(s.x, s.y, 10, 0);
        if (s.kind !== "flame" && s.kind !== "wave") s.life = 0;
      }
      if (s.y > gy + 2 && s.kind !== "flame" && s.kind !== "wave") {
        if (s.kind === "rocket") this.blast(s.x, s.y, 10, 2);
        s.life = 0;
      }
    }
    this.shots = this.shots.filter(
      (s) => s.life > 0 && s.x > this.camX - 20 && s.x < this.camX + this.W + 20 && s.y > -40,
    );
  }

  // An explosion of ours: it harms foes, the turret and the boss, frees and opens what it reaches.
  private blast(x: number, y: number, r: number, dmg: number) {
    this.boomAt(x, y, Math.max(8, r * 0.6), 0.5);
    this.shake = Math.max(this.shake, 3);
    this.sound.boom();
    if (!dmg) return;
    const area = { x: x - r, y: y - r, w: r * 2, h: r * 2 };
    this.blasting = true;
    for (const f of [...this.foes])
      if (f.state !== "fall" && overlap(area, f)) this.hurtFoe(f, dmg, false);
    this.blasting = false;
    for (const c of [...this.crates])
      if (overlap(area, { x: c.x, y: c.y, w: 12, h: 11 })) this.openCrate(c);
    for (const m of this.mates)
      if (m.state === "bound" && overlap(area, { x: m.x, y: m.feet - 12, w: 12, h: 12 }))
        this.freeMate(m);
    if (this.turret && overlap(area, { x: this.turret.x, y: this.gy - 22, w: 36, h: 22 }))
      this.damage(this.turret, dmg, { x, y });
    const b = this.boss;
    this.blasting = true;
    if (b && b.state !== "drop")
      for (const t of this.mechanic?.targets() ?? [])
        if (overlap(area, t.box)) t.hit({ damage: dmg, blast: true });
    if (b && overlap(area, { x: b.x, y: this.gy - BOSS.h - b.hop, w: BOSS.w, h: BOSS.h }))
      this.damage(b, dmg, { x, y });
    this.blasting = false;
    this.bossFallen();
  }

  private updateHostiles(dt: number) {
    const { gy, hero } = this;
    const hb = this.heroBox();
    for (const h of this.hostiles) {
      h.vy += h.grav * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (
        hero.dead <= 0 &&
        (h.kind === "nit" || h.kind === "invite") &&
        overlap(hb, { x: h.x - 4, y: h.y - 3, w: 8, h: 6 })
      ) {
        this.officeHit(h);
        h.y = 9999;
        continue;
      }
      if (hero.dead <= 0 && overlap(hb, { x: h.x - 1.5, y: h.y - 1.5, w: 3, h: 3 })) {
        const front = Math.sign(h.vx) === -hero.facing;
        if (
          hero.guard &&
          front &&
          h.kind !== "bomb" &&
          parries({ pressed: this.guardedAt, now: this.t })
        )
          this.parry(h);
        else if (hero.guard && front && h.kind !== "shell" && h.kind !== "bomb") {
          this.burst(h.x, h.y, 5, [INK.white, "#a8e4ff"], 60); // blocked
          this.tracker.observe("block");
          this.sound.hit();
        } else this.kill();
        h.y = 9999;
      }
      if (h.y >= gy - 1 && h.y < 9000) {
        this.land(h);
        h.y = 9999;
      }
    }
    this.hostiles = this.hostiles.filter(
      (h) => h.y < 9000 && h.x > this.camX - 30 && h.x < this.camX + this.W + 30,
    );
    // Shockwaves run along the ground, towards the hero; only the air is safe.
    for (const w of this.waves) {
      w.x -= w.speed * dt;
      if (Math.random() < 0.7)
        this.parts.push({
          x: w.x,
          y: gy - 1,
          vx: rand(-10, 10),
          vy: rand(-50, -20),
          life: 0.3,
          max: 0.3,
          color: this.map.theme.ground.light,
          size: 2,
          grav: 200,
        });
      if (hero.ground && hero.feet >= gy - 0.5 && Math.abs(hero.x + 8 - w.x) < 6) this.kill();
    }
    this.waves = this.waves.filter((w) => w.x > this.camX - 10);
  }

  private updateThings(dt: number) {
    const { gy } = this;
    this.walkUpToBoards();
    this.walkTheLoop();
    this.colleagues.update(dt);
    for (const c of this.crates) {
      if (c.floor >= 0) continue;
      c.y += (this.H / 12) * dt;
      c.x += Math.sin(this.t * 1.8 + c.seed) * 3 * dt;
      if (c.y >= gy - 10) {
        c.y = gy - 10;
        c.floor = c.y;
        for (let i = 0; i < 5; i++)
          this.parts.push({
            x: c.x + 6 + rand(-4, 4),
            y: gy - 1,
            vx: rand(-30, 30),
            vy: rand(-26, -6),
            life: 0.5,
            max: 0.5,
            color: this.map.theme.ground.light,
            size: 2,
            grav: 40,
          });
      }
    }
    const hb = this.heroBox();
    for (const it of [...this.items]) {
      it.t += dt;
      if (it.y < it.floor || it.vy < 0) {
        it.vy += 300 * dt;
        it.y = Math.min(it.floor, it.y + it.vy * dt);
        if (it.y >= it.floor) it.vy = 0;
      }
      // Once it rests, it drifts to a hero close by.
      if (it.vy === 0 && this.hero.dead <= 0 && Math.abs(it.y + 9 - this.hero.feet) < 24)
        it.x = pullToward(it.x + 4.5, this.hero.x + 8, dt) - 4.5;
      if (this.hero.dead <= 0 && overlap(hb, { x: it.x, y: it.y, w: 9, h: 9 })) this.collect(it);
    }
    // A skill waits for the player; the rest goes after a while.
    this.items = this.items.filter((it) => it.p || it.t < 12);
    for (const a of this.alerts) a.t += dt;
    this.alerts = this.alerts.filter((a) => a.t < 1.4);
    for (const m of this.mates) {
      m.t += dt;
      if (m.state === "free" && m.t > 0.8 && m.t - dt <= 0.8)
        this.drop(m.gift, { x: m.x + 2, y: m.feet - 14, floor: m.feet - 9 });
      if (m.state === "free" && m.t > 1.2) m.x -= 70 * dt;
    }
    this.mates = this.mates.filter((m) => m.x > this.camX - 30);
  }

  private effects(dt: number) {
    const { gy } = this;
    for (const p of this.parts) {
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.grav > 100) Object.assign(p, landed({ speck: p, floor: gy }));
      p.life -= dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const c of this.cubes) {
      c.vy += 300 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y > gy - 6) {
        [c.y, c.vy, c.vx] = [gy - 6, c.vy * -0.42, c.vx * 0.7];
        if (Math.abs(c.vy) < 20) c.vy = 0;
      }
    }
    for (const b of this.booms) b.t += dt;
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < RING.time);
    this.booms = this.booms.filter((b) => b.t < b.dur);
    for (const n of this.notes) n.t += dt;
    const live = this.notes.filter((n) => n.t < 0.9);
    const events = live.filter((n) => !n.ambient).slice(-NOTES.events);
    const ambient = live.filter((n) => n.ambient).slice(-NOTES.ambient);
    this.notes = [...events, ...ambient];
    const banner = this.banners.at(0);
    if (banner && (banner.t += dt) > banner.dur) this.banners.shift();
    else if (banner && this.banners.length > 1 && banner.t > 0.9) this.banners.shift();
  }

  // A dash or a roll drops a copy of the hero every few frames; old copies fall away.
  private leaveTrail() {
    const { hero, t } = this;
    this.trail = this.trail.filter((g) => t - g.at < GHOST.keep);
    const fast = this.fx.afterimages && (hero.dash > 0 || hero.roll > 0);
    const last = this.trail.at(-1);
    if (!fast || (last && t - last.at < GHOST.every)) return;
    const sheet = hero.crouch ? this.sp.crouch : this.sp.hero.at(3);
    if (!sheet) return;
    this.trail.push({
      x: Math.round(hero.x),
      y: Math.round(hero.feet - sheet.h + 2),
      at: t,
      flip: hero.facing === -1,
      img: sheet.flash,
    });
  }

  // A sprite filled with one colour, made once per sprite and colour.
  private tinted(img: HTMLCanvasElement, color: string) {
    const byColor = this.tints.get(img) ?? new Map<string, HTMLCanvasElement>();
    this.tints.set(img, byColor);
    const kept = byColor.get(color);
    if (kept) return kept;
    const c = document.createElement("canvas");
    [c.width, c.height] = [img.width, img.height];
    const g = c.getContext("2d");
    if (!g) return img;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    byColor.set(color, c);
    return c;
  }

  private drawTrail() {
    const { ctx, t } = this;
    const shades = [INK.violetLight, INK.violet, INK.mortar];
    for (const g of this.trail) {
      const ghost = ghostOf(t - g.at);
      if (!ghost) continue;
      const img = this.tinted(g.img, shades.at(ghost.shade) ?? INK.mortar);
      if (!ghost.thin) {
        this.blit(img, g.x, g.y, g.flip);
        continue;
      }
      for (let row = 0; row < img.height; row += 2) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(g.x, g.y + row, img.width, 1);
        ctx.clip();
        this.blit(img, g.x, g.y, g.flip);
        ctx.restore();
      }
    }
  }

  // A puff of dust either side of the feet, on a hard landing.
  private dust(x: number, feet: number) {
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        this.parts.push({
          x: x + side * (4 + i * 2),
          y: feet - 1 - (i % 2),
          vx: side * rand(25, 45),
          vy: -rand(5, 15),
          life: 0.3,
          max: 0.3,
          color: this.map.theme.ground.light,
          size: i ? 1 : 2,
          grav: 30,
        });
  }

  // Specks thrown up from a point; with `away`, sparks flying off the side that was struck.
  private burst(
    x: number,
    y: number,
    n: number,
    colors: readonly string[],
    speed = 70,
    away?: 1 | -1,
  ) {
    for (let i = 0; i < n; i++) {
      const a = away ? sprayAngle({ away, r: Math.random() }) : rand(-Math.PI, 0),
        v = rand(speed * 0.3, speed);
      const max = rand(0.4, 0.9);
      this.parts.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: max,
        max,
        color: colors.at(i % colors.length) ?? INK.soot,
        size: Math.random() < 0.3 ? 2 : 1,
        grav: 260,
      });
    }
  }

  private boomAt(x: number, y: number, r: number, dur: number) {
    const lobes = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2 + rand(-0.4, 0.4);
      return {
        dx: Math.cos(a) * r * 0.45,
        dy: Math.sin(a) * r * 0.4 - r * 0.1,
        r: r * rand(0.45, 0.65),
      };
    });
    this.booms.push({ x, y, r, t: 0, dur, lobes });
  }

  // ── The debrief ────────────────────────────────────────────────────────────────────────────
  private rank() {
    if (this.eggs.cheated()) return WORDS.cheated;
    const { deaths, fired, landed } = this.here;
    const pickups = this.chapter().pickups;
    const skills = pickups.filter((p) => this.got.includes(p)).length;
    return rankOf({
      cleared: !this.failed,
      continues: this.continues,
      deaths,
      skills,
      total: pickups.length,
      accuracy: landed / Math.max(1, fired),
      debt: this.ledger.total(),
    });
  }

  // The map is cleared: its review is read out at the debrief, and its bonus joins the score.
  private reviewMap() {
    const pickups = this.chapter().pickups;
    this.review = reviewOf({
      run: {
        ...this.here,
        par: this.map.par,
        skills: pickups.filter((p) => this.got.includes(p)).length,
        total: pickups.length,
        debt: this.ledger.total(),
        stage: this.stage,
      },
      weights: TALLY,
    });
    this.score = Math.max(0, this.score + bonusOf(this.review));
    this.eggs.did("score", undefined, this.score);
  }
  private stats() {
    const secs = Math.round(this.seconds);
    return [
      [this.L.score, String(this.score).padStart(7, "0")],
      [this.L.skills, `${this.got.length}/${this.allPickups().length}`],
      [this.L.kills, String(this.kills)],
      [this.L.mates, String(this.freed)],
      [this.L.deaths, String(this.here.deaths)],
      [this.L.credits, String(this.continues)],
      [this.L.secrets, `${this.found.size}/${MOVES.length}`],
      [this.L.time, `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`],
    ] as const;
  }
  private headline() {
    return this.failed ? this.L.failed : this.isLast() ? this.L.congrats : this.L.clear;
  }

  private showEnd() {
    const again = this.failed || this.isLast();
    const play = again ? this.L.replay : this.L.next;
    const note = again
      ? this.L.replayNote
      : this.L.nextNote
          .replace("{n}", String(this.stage + 2))
          .replace("{total}", String(this.order.length));
    paintEndButton({ button: this.playBtn, words: { title: play, note } });
    this.here.beaten = this.saves.record({
      map: this.map.id,
      score: this.score - this.here.from,
      cleared: !this.failed,
    });
    if (this.perf) this.flashToast(this.perf.print());
    const spoken = this.stats()
      .map(([k, v]) => `${k.toLowerCase()} ${v}`)
      .join(", ");
    const tail = this.failed ? "" : this.isLast() ? this.L.congratsLine : this.L.nextUnlocked;
    const rank = `${this.L.rank.toLowerCase()} ${this.rank()}`;
    this.say([this.headline(), spoken, rank, this.bestLine(), tail].filter(Boolean).join(". "));
  }
  // The buttons under the debrief, once its first rows are in.
  private openEnd() {
    this.end.hidden = false;
    this.measureEnd();
    this.playBtn.focus({ preventScroll: true });
  }
  private bestLine() {
    if (!this.here.beaten) return "";
    const earned = String(this.score - this.here.from).padStart(7, "0"); // as the score reads
    return this.L.newBest.replace("{score}", earned);
  }

  // ── Drawing ────────────────────────────────────────────────────────────────────────────────
  private draw() {
    const { ctx, W, H } = this;
    ctx.clearRect(0, 0, W, H);
    if (this.phase === "boot") return this.drawBoot();
    if (this.phase === "title") return this.drawTitle();
    if (this.phase === "select") return this.drawSelect();
    ctx.save();
    if (this.shake > 0 && this.fx.shake)
      ctx.translate(
        Math.round(rand(-this.shake, this.shake)),
        Math.round(rand(-this.shake, this.shake)),
      );
    this.drawWorld();
    this.drawWeather();
    ctx.restore();
    if (this.fighting() || this.phase === "continue") this.hud();
    if (this.phase === "play") this.drawAlerts();
    this.drawFoeBar();
    if (this.phase === "brief") this.briefing();
    if (this.phase === "warning") this.warning();
    if (
      this.phase === "play" &&
      this.lockAt === undefined &&
      this.cleared > 0 &&
      this.t - this.cleared < 3 &&
      Math.floor(this.t * 3) % 2 === 0
    )
      drawText(ctx, this.L.goOn, W - 10, this.zones().goOn, 2, GOLD, {
        outline: INK.soot,
        align: "right",
      });
    if (!this.reading) this.banner();
    if (this.phase === "continue") this.drawContinue();
    if (this.phase === "over") this.bigText(this.L.failed, INK.rust);
    if (this.phase === "clear") this.debrief();
    if (this.paused) this.menu.draw(this.t);
    if (this.degraded && this.fighting()) this.consoleSpam();
    if (this.inLoop()) this.buildBar();
    if (this.crash) this.tornFrames(this.crash.t);
    this.whiteboard?.draw();
    if (this.reading) {
      ctx.globalAlpha = 0.45;
      art.rect(ctx, 0, 0, W, H, INK.soot); // the world waits behind the message
      ctx.globalAlpha = 1;
    }
  }

  // A foe coming from off screen: a blinking mark at that edge, at its height.
  private drawAlerts() {
    const { ctx, W, gy } = this;
    for (const a of this.alerts) {
      if (Math.floor(a.t * 8) % 2) continue;
      const x = a.side === -1 ? 3 : W - 12;
      art.block(ctx, x, gy - 26, 9, 11, INK.rust);
      drawText(ctx, "!", x + 5, gy - 24, 1, INK.goldLight, { outline: INK.soot, align: "center" });
      const tip = a.side === -1 ? x - 2 : x + 10;
      art.rect(ctx, tip, gy - 22, 2, 3, INK.rust);
    }
  }

  // The keys, one row of keycaps along the ground, while the HUD's model shows them: after a key
  // is first used and after a pause. Drawn at the alpha the model set.
  private keycap(x: number, y: number, key: string) {
    const w = textWidth(key) + CAP.pad;
    art.block(this.ctx, x, y, w, 9, INK.sandLight);
    art.rect(this.ctx, x, y + 8, w, 1, INK.khaki);
    drawText(this.ctx, key, x + 3, y + 1, 1, INK.soot);
    return w;
  }
  private keyStrip() {
    const { ctx, W, H, L } = this;
    const strip = stripFor({ keys: stripOf(this.settings.keys), words: L, room: W - 8 });
    let x = Math.round((W - strip.width) / 2);
    const y = H - 13;
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = 0.8 * alpha;
    art.rect(ctx, 0, y - 3, W, 16, INK.soot);
    ctx.globalAlpha = alpha;
    for (const [k, l] of strip.keys) {
      x += this.keycap(x, y, k) + CAP.gap;
      x += drawText(ctx, l, x, y + 1, 1, INK.sandLight) + CAP.after;
    }
  }

  // Leaves, rain or sand across the stage; none when motion is reduced.
  private drawWeather() {
    const { ctx, W, gy, t, map } = this;
    if (!this.fx.weather) return;
    const [far, near] = map.theme.weather.colors;
    for (const f of flakesOf({ kind: map.theme.weather.kind, t, cam: this.camX, w: W, h: gy })) {
      const color = f.near ? near : far;
      if (f.splash) {
        art.rect(ctx, f.x - 1, gy - 1, 1, 1, color);
        art.rect(ctx, f.x + 1, gy - 2, 1, 1, color);
        continue;
      }
      const steps = Math.max(Math.abs(f.dx), Math.abs(f.dy), 1);
      for (let i = 0; i < steps; i++)
        art.rect(ctx, f.x - (f.dx * i) / steps, f.y - (f.dy * i) / steps, 1, 1, color);
    }
  }

  private drawWorld() {
    const { ctx, W, gy, t, map } = this;
    const cam = Math.round(this.camX);
    art.scenery(ctx, { map, ground: this.groundImg, cam, W, gy, t });
    ctx.save();
    ctx.translate(-cam, 0);
    for (const b of this.boards) art.whiteboard(ctx, b.x, gy, t, b.used);
    this.drawProps();
    this.colleagues.draw({ ctx, t });
    for (const m of this.mates) {
      art.mate(ctx, m.x, m.feet, m.state === "free", m.t);
      if (m.state === "bound" && Math.floor(t * 2) % 2 === 0)
        drawText(ctx, this.L.help, m.x + 6, m.feet - 22, 1, INK.goldLight, {
          outline: INK.soot,
          align: "center",
        });
    }
    for (const c of this.crates) this.drawCrate(c);
    for (const it of this.items) this.drawItem(it);
    if (this.turret) {
      const tu = this.turret;
      const a = Math.atan2(this.hero.feet - 10 - (gy - 22), this.hero.x + 8 - (tu.x + 18));
      art.turret(
        ctx,
        tu.x,
        gy,
        map.theme,
        t,
        Math.min(-0.15, a < 0 ? a : -Math.PI + 0.15),
        tu.telegraph > 0,
        tu.flash > 0,
      );
    }
    for (const f of this.foes) {
      if (this.degraded) {
        art.missing(ctx, f.x, f.y, f.w, f.h);
        continue;
      }
      this.drawFoe(f);
    }
    if (this.boss) this.drawBoss(this.boss);
    if (this.boss) this.mechanic?.draw(ctx, t);
    for (const c of this.cubes) {
      art.block(ctx, c.x, c.y, 6, 6, c.color);
      ctx.globalAlpha = 0.45;
      art.rect(ctx, c.x, c.y, 6, 1, INK.white);
      ctx.globalAlpha = 1;
      if (c.label)
        drawText(ctx, c.label.slice(0, 8), c.x + 3, c.y - 8, 1, INK.goldLight, {
          outline: INK.soot,
          align: "center",
        });
    }
    this.drawHero();
    if (this.carried)
      art.item(ctx, { id: this.carried, x: this.hero.x + 2, y: this.hero.feet - 28 });
    this.drawShots();
    for (const h of this.hostiles) this.drawHostile(h);
    for (const w of this.waves)
      for (let i = 0; i < 4; i++)
        art.rect(ctx, w.x - i * 2, gy - 5 + i, 2, 5 - i, map.theme.ground.light);
    if (this.sweep) this.drawSweep(this.sweep);
    // Specks step down their own palette and blink out: never a see-through pixel.
    for (const p of this.parts) {
      const fade = fadeOf({ life: p.life, max: p.max, now: this.t });
      if (!fade.shown) continue;
      const size = fade.shrink ? 1 : p.size;
      art.rect(ctx, p.x, p.y, size, size, darker(p.color, fade.steps));
    }
    for (const b of this.booms) this.drawBoom(b);
    for (const r of this.rings) this.drawRing(r);
    if (this.phase === "fall" && this.boss) this.drawVortex(this.boss);
    // A note stays on the stage, whole, even when it pops up near an edge.
    for (const n of this.notes) {
      const text = clipLine({ text: n.text, width: this.W - 8 });
      const half = textWidth(text) / 2;
      const x = Math.max(this.camX + 4 + half, Math.min(this.camX + this.W - 4 - half, n.x));
      drawText(ctx, text, x, n.y - n.t * 16, 1, n.ambient ? INK.sand : n.color, {
        outline: INK.soot,
        align: "center",
      });
    }
    this.eggs.draw();
    this.drawHint();
    ctx.restore();
  }

  private blit(img: HTMLCanvasElement, x: number, y: number, flip = false, scale = 1) {
    const { ctx } = this;
    if (!flip)
      return ctx.drawImage(
        img,
        Math.round(x),
        Math.round(y),
        img.width * scale,
        img.height * scale,
      );
    ctx.save();
    ctx.translate(Math.round(x) + img.width * scale, Math.round(y));
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, img.width * scale, img.height * scale);
    ctx.restore();
  }

  private drawCrate(c: Crate) {
    const { ctx } = this;
    const x = Math.round(c.x),
      y = Math.round(c.y);
    if (c.floor < 0) {
      ctx.drawImage(this.sp.chute.img, x - 3, y - 10);
      art.line(ctx, x - 2, y - 6, x, y, INK.soot);
      art.line(ctx, x + 13, y - 6, x + 11, y, INK.soot);
    }
    ctx.drawImage(this.sp.crate.img, x, y);
    drawText(ctx, WEAPONS[c.weapon].letter, x + 6, y + 2, 1, INK.goldLight, {
      outline: INK.soot,
      align: "center",
    });
  }

  private drawItem(it: Item) {
    if (!it.p && it.t > 9 && Math.floor(it.t * 8) % 2) return; // about to vanish
    const bob = it.vy === 0 ? Math.round(Math.sin(it.t * 5)) : 0;
    const letter = {
      weapon: WEAPONS[it.weapon ?? "rapid"].letter,
      bombs: "B",
      life: "1",
      nothing: "★", // the skill alone
    }[it.kind];
    art.box(this.ctx, it.x, it.y + bob, it.kind === "life" ? INK.violetLight : INK.gold);
    drawText(this.ctx, letter, it.x + 5, it.y + bob + 1, 1, INK.soot, { align: "center" });
  }

  private drawHero() {
    const { ctx, hero, t } = this;
    this.drawTrail();
    if (hero.inv > 0 && Math.floor(t * 16) % 2 === 0 && hero.dead <= 0) return;
    const sheet = hero.crouch
      ? this.sp.crouch
      : !hero.ground
        ? this.sp.hero.at(3)
        : hero.moving
          ? this.sp.hero.at(1 + (Math.floor(t * 10) % 2))
          : this.sp.hero.at(0);
    if (!sheet) return;
    const back = hero.recoil > 0 ? -hero.facing : 0;
    const x = Math.round(hero.x + back),
      y = Math.round(hero.feet - sheet.h + 2);
    if (hero.dead > 0) {
      ctx.save();
      ctx.translate(x + 8, y + 10);
      ctx.rotate(hero.facing * -Math.min(1.5, (1.5 - hero.dead) * 3));
      ctx.drawImage(Math.floor(t * 12) % 2 ? sheet.flash : sheet.img, -8, -10);
      ctx.restore();
      return;
    }
    this.drawAura(sheet.img, x, y);
    // Squashed or stretched from the feet up, in whole pixels.
    const pose = poseOf({
      sinceJump: t - hero.jumped,
      sinceLand: t - hero.landedAt,
      impact: hero.impact,
    });
    const [w, h] = [sheet.img.width + pose.dw, sheet.img.height + pose.dh];
    const px = x - Math.round(pose.dw / 2),
      py = y - pose.dh;
    if (hero.facing === 1) ctx.drawImage(sheet.img, px, py, w, h);
    else {
      ctx.save();
      ctx.translate(px + w, py);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet.img, 0, 0, w, h);
      ctx.restore();
    }
    const s = this.shoulder();
    art.arm(ctx, {
      x: s.x + back,
      y: s.y - Math.round(pose.dh * 0.6), // the arm rides the squashed shoulder
      angle: hero.angle,
      gold: hero.weapon !== "pistol",
      flash: hero.flash > 0,
    });
    if (hero.guard) {
      // A shield of light in front, flickering.
      const gx = x + (hero.facing === 1 ? 15 : -1);
      for (let i = 0; i < 16; i++)
        art.rect(
          ctx,
          gx + Math.round(Math.sin(i * 0.4) * 1.5) * hero.facing,
          y + 3 + i,
          1,
          1,
          (i + Math.floor(t * 20)) % 3 ? "#a8e4ff" : INK.white,
        );
    }
    if (hero.slash > 0)
      for (let i = 0; i < 9; i++) {
        const a = -1.2 + i * 0.3;
        art.rect(
          ctx,
          x + 8 + hero.facing * (8 + Math.cos(a) * hero.reach),
          y + 10 + Math.sin(a) * hero.reach,
          2,
          2,
          i % 2 ? INK.white : INK.goldLight,
        );
      }
  }

  private drawShots() {
    const { ctx, t } = this;
    for (const s of this.shots) {
      if (s.kind === "prop" && s.prop) {
        art.item(ctx, { id: s.prop, x: s.x - 5, y: s.y - 4, spin: Math.floor(t * 14) % 4 });
        continue;
      }
      if (s.kind === "flame") {
        const p = 1 - s.life / WEAPONS.flame.life;
        art.disc(
          ctx,
          s.x,
          s.y,
          1 + p * 4,
          p < 0.4 ? INK.goldLight : p < 0.7 ? INK.gold : INK.ember,
        );
      } else if (s.kind === "rocket") {
        art.block(ctx, s.x - 2, s.y - 1, 4, 2, INK.stoneLight);
        art.rect(
          ctx,
          s.x - 3 - Math.sign(s.vx) * 2,
          s.y - 1,
          2,
          2,
          Math.floor(t * 20) % 2 ? INK.gold : INK.ember,
        );
      } else if (s.kind === "bomb") art.block(ctx, s.x - 1, s.y - 1, 3, 3, INK.olive);
      else if (s.kind === "wave") {
        // a crescent of energy, flickering
        const f = Math.sign(s.vx);
        for (let i = -5; i <= 5; i++)
          art.rect(
            ctx,
            s.x - f * Math.abs(i) * 0.6,
            s.y + i,
            3,
            1,
            Math.abs(i) < 2 ? INK.white : Math.floor(t * 20 + i) % 2 ? INK.goldLight : "#a8e4ff",
          );
      } else {
        art.rect(ctx, s.x, s.y, 2, 2, INK.goldLight);
        art.rect(ctx, s.x - s.vx * 0.012, s.y - s.vy * 0.012, 1, 1, INK.gold);
      }
    }
  }

  private drawBoss(b: Boss) {
    art.boss(
      this.ctx,
      this.map.boss.art,
      Math.round(b.x),
      Math.round(this.gy - BOSS.h + 1 - b.hop),
      {
        hurt: 1 - b.hp / b.max,
        phase: b.phase,
        t: this.t,
        flash: b.flash > 0,
        mouth: b.state === "volley" && b.t < 0.5 && Math.floor(this.t * 12) % 2 === 0,
        eye: Boolean(this.sweep) && Math.floor(this.t * 14) % 2 === 0,
      },
    );
  }

  private drawSweep(sw: Sweep) {
    const { ctx, map } = this;
    const b = this.boss;
    if (!b) return;
    const from = b.x + 4,
      to = this.camX;
    const [core, edge] = map.theme.sweep;
    if (sw.t < sw.charge) {
      if (Math.floor(this.t * 16) % 2) art.rect(ctx, to, sw.y, from - to, 1, edge);
      art.disc(ctx, from, sw.y, 1 + (sw.t / sw.charge) * 3, core);
      return;
    }
    art.rect(ctx, to, sw.y - 3, from - to, 6, edge);
    art.rect(ctx, to, sw.y - 1, from - to, 2, core);
    for (let x = to; x < from; x += 7)
      art.rect(ctx, x + (Math.floor(this.t * 40) % 7), sw.y - 4 + (x % 3), 2, 1, core);
    art.disc(ctx, from, sw.y, 5, core);
  }

  // The boss caves in: debris winds into a dark core ringed in light, which shrinks to a burning
  // point, flashes white, and bursts (split). Whole pixels in the palette, as everything else.
  private drawVortex(b: Boss) {
    const since = this.pt - VORTEX_AT;
    if (since < 0) return;
    const { ctx } = this;
    const { beat, k } = beatOf(since);
    const cx = b.x + BOSS.w / 2,
      cy = this.gy - BOSS.h / 2;
    const colors = this.map.theme.debris;
    if (beat === "pull") {
      for (let i = 0; i < 28; i++) {
        const p = spiralAt({ i, n: 28, k, r: 60 });
        art.rect(
          ctx,
          cx + p.x,
          cy + p.y,
          i % 3 ? 1 : 2,
          1,
          colors.at(i % colors.length) ?? INK.gold,
        );
      }
      const core = 3 + k * 7;
      art.disc(ctx, cx, cy, core + 2, Math.floor(this.t * 20) % 2 ? INK.violetLight : INK.violet);
      art.disc(ctx, cx, cy, core, INK.soot);
      return;
    }
    if (beat === "feed") {
      const core = 10 * (1 - k) + 1;
      art.disc(ctx, cx, cy, core + 2, k < 0.5 ? INK.gold : INK.goldLight);
      art.disc(ctx, cx, cy, core, k < 0.6 ? INK.soot : INK.white);
      return;
    }
    if (beat === "implode" && this.fx.flash) art.disc(ctx, cx, cy, 40, INK.white);
  }

  // A shockwave: a ring of pixels racing out, stepping down the palette as it goes.
  private drawRing(r: Pt & { t: number }) {
    const k = r.t / RING.time;
    const radius = 6 + k * RING.reach;
    const color = darker(INK.goldLight, Math.floor(k * 3));
    const steps = Math.ceil(radius * 2.5);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      art.rect(this.ctx, r.x + Math.cos(a) * radius, r.y + Math.sin(a) * radius * 0.6, 1, 1, color);
    }
  }

  // The outline of a sprite, worked out once from its pixels.
  private outline(img: HTMLCanvasElement) {
    const kept = this.outlines.get(img);
    if (kept) return kept;
    const data = img.getContext("2d")?.getImageData(0, 0, img.width, img.height).data;
    const filled = Array.from({ length: img.height }, (_, y) =>
      Array.from({ length: img.width }, (_, x) => (data?.[(y * img.width + x) * 4 + 3] ?? 0) > 0),
    );
    const edge = outlineOf(filled);
    this.outlines.set(img, edge);
    return edge;
  }

  // The energy for the special moves, on the hero's own outline instead of a bar (hud.ts, litOf):
  // lit from the feet up as it fills; with enough for every special the hero burns, a flame
  // licking up the outline.
  private drawAura(img: HTMLCanvasElement, x: number, y: number) {
    const { hero, t } = this;
    const edge = this.outline(img);
    const at = (p: { x: number; y: number }) =>
      hero.facing === 1 ? x + p.x : x + img.width - 1 - p.x;
    if (this.energy < Math.max(...MOVES.map((m) => m.cost))) {
      for (const p of litOf({ edge, height: img.height, share: this.energy / ENERGY.max }))
        art.rect(this.ctx, at(p), y + p.y, 1, 1, ENERGY_INK);
      return;
    }
    edge.forEach((p, i) => {
      const flame = flameOf({ i, t });
      if (!flame.lit) return;
      const color = flame.hot ? INK.goldLight : i % 3 ? INK.gold : INK.ember;
      art.rect(this.ctx, at(p), y + p.y - flame.lick, 1, 1, color);
    });
  }

  private drawBoom(b: Boom) {
    const { ctx } = this;
    const p = b.t / b.dur;
    const grow = 0.4 + 0.6 * ease(Math.min(1, p * 2.2));
    if (p < 0.12) return art.disc(ctx, b.x, b.y, b.r * grow * 0.9, INK.white);
    if (p < 0.55) {
      const hot = p < 0.3;
      for (const l of b.lobes)
        art.disc(ctx, b.x + l.dx * grow, b.y + l.dy * grow, l.r * grow, hot ? INK.gold : INK.ember);
      art.disc(ctx, b.x, b.y, b.r * grow * 0.5, hot ? INK.goldLight : INK.gold);
      if (!hot)
        for (const l of b.lobes)
          art.disc(ctx, b.x + l.dx * grow * 0.6, b.y + l.dy * grow * 0.6, l.r * 0.35, INK.gold);
      return;
    }
    const q = (p - 0.55) / 0.45;
    for (const l of b.lobes)
      art.dither(
        ctx,
        b.x + l.dx * (1 + q * 0.6),
        b.y + l.dy - q * b.r * 0.8,
        l.r * (1 - q * 0.5),
        q < 0.5 ? INK.mortar : INK.soot,
        q,
      );
  }

  // A framed box of the soot field, edged in the map's plate, riveted in gold.
  private frame3(x: number, y: number, w: number, h: number) {
    const { ctx } = this;
    const [, light, dark] = this.map.theme.plate;
    ctx.globalAlpha = 0.94;
    art.rect(ctx, x, y, w, h, INK.soot);
    ctx.globalAlpha = 1;
    for (const [c, i] of [
      [light, 0],
      [dark, 2],
    ] as const) {
      art.rect(ctx, x + i, y + i, w - i * 2, 1, c);
      art.rect(ctx, x + i, y + h - 1 - i, w - i * 2, 1, c);
      art.rect(ctx, x + i, y + i, 1, h - i * 2, c);
      art.rect(ctx, x + w - 1 - i, y + i, 1, h - i * 2, c);
    }
    for (const [rx, ry] of [
      [2, 2],
      [w - 3, 2],
      [2, h - 3],
      [w - 3, h - 3],
    ] as const)
      art.rect(ctx, x + rx, y + ry, 1, 1, INK.gold);
  }

  private bigText(text: string, ink: string) {
    const { ctx, W, H } = this;
    const s = fitScale(text, W - 16, 5);
    ctx.globalAlpha = 0.6;
    art.rect(ctx, 0, H * 0.36 - 6, W, GLYPH_H * s + 12, INK.soot);
    ctx.globalAlpha = 1;
    drawText(ctx, text, W / 2, H * 0.36, s, ink === INK.goldLight ? GOLD : ink, {
      outline: INK.soot,
      align: "center",
    });
  }

  // ── Intro screens ──────────────────────────────────────────────────────────────────────────
  // The power-on badge of a made-up system: letters fall in and lock, chrome shines, a line types.
  private drawBoot() {
    const { ctx, W, H, L, pt } = this;
    art.rect(ctx, 0, 0, W, H, "#000000");
    const text = L.boot;
    const s = fitScale(text, W - 24, 5);
    const w = textWidth(text, s);
    const x0 = Math.round((W - w) / 2),
      y0 = Math.round(H * 0.38);
    const done = 0.3 + text.length * 0.11 + 0.15;
    [...text].forEach((ch, i) => {
      const at = 0.3 + i * 0.11;
      if (pt < at) return;
      const p = Math.min(1, (pt - at) / 0.22);
      const y = y0 - (i % 2 ? -1 : 1) * (1 - ease(p)) * H * 0.4;
      drawText(
        ctx,
        ch,
        x0 + i * 6 * s,
        y,
        s,
        p < 1 ? INK.white : CHROME,
        p < 1 ? {} : { outline: "#1a2440" },
      );
    });
    const sweep = (pt - done - 0.5) / 0.6;
    if (sweep > 0 && sweep < 1) {
      ctx.save();
      ctx.beginPath();
      const sx = x0 - 20 + sweep * (w + 40);
      ctx.moveTo(sx, y0 - 4);
      ctx.lineTo(sx + 8, y0 - 4);
      ctx.lineTo(sx + 2, y0 + GLYPH_H * s + 4);
      ctx.lineTo(sx - 6, y0 + GLYPH_H * s + 4);
      ctx.clip();
      drawText(ctx, text, x0, y0, s, INK.white);
      ctx.restore();
    }
    if (pt > done) {
      const bw = Math.round((w + 16) * ease(Math.min(1, (pt - done) / 0.4)));
      art.rect(ctx, (W - bw) / 2, y0 + GLYPH_H * s + 6, bw, 2, INK.rust);
      art.rect(ctx, (W - bw) / 2, y0 + GLYPH_H * s + 9, bw, 1, INK.gold);
    }
    if (pt > done + 0.4)
      drawText(
        ctx,
        L.bootLine.slice(0, Math.floor((pt - done - 0.4) * 30)),
        W / 2,
        y0 + GLYPH_H * s + 16,
        1,
        "#b8c4d6",
        { align: "center" },
      );
  }

  // The title as a column (layout.ts): on a short stage the small print goes first.
  private drawTitle() {
    const { ctx, W, H, L, pt, map } = this;
    const [base, light, dark] = map.theme.plate;
    drawBehindTitle(
      { ctx, W, H, gy: this.gy, t: this.t, map, ground: this.groundImg, sprites: this.sp },
      { idle: this.t - this.aloneSince, motion: this.fx.attract },
    );
    const colon = map.title.indexOf(":");
    const lead = colon < 0 ? "" : map.title.slice(0, colon + 1);
    const word = colon < 0 ? map.title : map.title.slice(colon + 1).trim();
    const s = fitScale(word, W - 40, 6);
    const pw = textWidth(word, s) + 24,
      ph = GLYPH_H * s + 20;
    const hero = this.sp.hero.at(0);
    const note = this.stage > 0 ? L.nextUnlocked : (this.note ?? this.eggs.note() ?? "");
    const chapterLine = `${L.chapter} ${MAPS.indexOf(map) + 1} · ${this.chapter().title}`;
    // Five pieces at most (hud.ts): the note, or else the rarity, is the one line of small print.
    const { placed } = column({
      pieces: titlePiecesOf({
        top: note || `${STARS[map.rarity]} ${L[map.rarity]}`,
        lead: Math.max(GLYPH_H * 2, hero ? hero.h * 2 - 4 : 0),
        plate: ph,
        chapter: chapterLine,
        press: touch() ? L.tapStart : L.press,
      }),
      top: 6,
      bottom: H - 12,
      width: W - 16,
      gap: 5,
    });
    const [top, leadRow, plate, chapter, press] = placed;
    const look = { outline: INK.soot, align: "center" } as const;
    drawPlaced({
      ctx,
      placed: top,
      x: W / 2,
      ink: note ? INK.goldLight : map.rarity === "rare" ? INK.gold : INK.sandLight,
      look,
    });
    const px = Math.round((W - pw) / 2),
      py = plate?.y ?? Math.round(H * 0.3);
    art.block(ctx, px, py, pw, ph, base);
    art.rect(ctx, px, py, pw, 2, light);
    art.rect(ctx, px, py + ph - 3, pw, 3, dark);
    for (let i = 0; i < pw - 6; i += 14) {
      art.rect(ctx, px + 4 + i, py + 4, 2, 2, light);
      art.rect(ctx, px + 4 + i, py + ph - 7, 2, 2, dark);
    }
    for (const h of this.stamps) {
      if (h.x < 0) continue;
      const hx = px + h.x * pw,
        hy = py + h.y * ph;
      art.disc(ctx, hx, hy, 3, dark);
      art.disc(ctx, hx, hy, 1.5, INK.soot);
      art.rect(ctx, hx - 3, hy - 3, 1, 1, light);
    }
    const slam = 0.3 + 6 * 0.16 + 0.1;
    if (pt > slam) {
      const big = pt - slam < 0.06 ? 1 : 0;
      drawText(ctx, word, W / 2, py + 10 - big * 3, s + big, GOLD, {
        outline: INK.soot,
        shadow: INK.rust,
        align: "center",
      });
    }
    if (lead && leadRow && pt > slam + 0.2) {
      const ls = fitScale(lead, pw - (hero ? 34 : 0), 2);
      drawText(ctx, lead, px + 4, leadRow.y + leadRow.height - GLYPH_H * ls, ls, INK.sandLight, {
        outline: INK.soot,
      });
    }
    if (pt > slam + 0.4) drawPlaced({ ctx, placed: chapter, x: W / 2, ink: light, look });
    if (pt <= slam + 0.6) return;
    if (hero) this.blit(hero.img, px + pw - 30, py - hero.h * 2 + 4, true, 2);
    if (Math.floor(this.t * 2) % 2 === 0)
      drawPlaced({ ctx, placed: press, x: W / 2, ink: GOLD, look });
    const lowest = press?.y ?? H;
    if (W >= 200 && lowest < H - 34)
      drawText(ctx, `${L.credits} 03`, W - 8, H - 22, 1, INK.sandLight, {
        outline: INK.soot,
        align: "right",
      });
  }

  // Four cards, one hero; the cursor blinks, the clock counts down.
  private drawSelect() {
    const { ctx, W, H, L, map } = this;
    const [base, light, dark] = map.theme.plate;
    art.rect(ctx, 0, 0, W, H, map.theme.menu);
    for (let y = 0; y < H; y += 4) art.rect(ctx, 0, y, W, 1, dark);
    drawText(ctx, L.select, W / 2, H * 0.1, fitScale(L.select, W - 16, 2), GOLD, {
      outline: INK.soot,
      shadow: INK.rust,
      align: "center",
    });
    const left = Math.max(0, Math.ceil(SELECT_TIME - this.pt));
    if (this.chosen < 0)
      drawText(
        ctx,
        String(left).padStart(2, "0"),
        W - 8,
        H * 0.1 + 18,
        2,
        left <= 5 ? INK.rust : INK.goldLight,
        { outline: INK.soot, align: "right" },
      );
    const hero = this.sp.hero.at(0);
    const cards = this.cards();
    cards.forEach((c, i) => {
      const x =
        c.x + (this.nope > 0 && i === this.cursor ? Math.round(Math.sin(this.nope * 60) * 2) : 0);
      const picked = this.chosen === i;
      art.block(ctx, x, c.y, c.w, c.h, i === 0 ? base : dark);
      art.rect(ctx, x, c.y, c.w, 1, light);
      art.rect(ctx, x + 2, c.y + 2, c.w - 4, c.h - 16, INK.soot);
      const scale = c.w >= 40 ? 2 : 1;
      if (hero) {
        const hx = x + (c.w - hero.w * scale) / 2,
          hy = c.y + c.h - 16 - hero.h * scale;
        if (i === 0)
          this.blit(
            picked && Math.floor(this.pt * 10) % 2 ? hero.flash : hero.img,
            hx,
            hy,
            false,
            scale,
          );
        else {
          ctx.globalAlpha = 0.35;
          this.blit(hero.flash, hx, hy, i % 2 === 1, scale);
          ctx.globalAlpha = 1;
          art.padlock(ctx, x + c.w / 2 - 4, c.y + (c.h - 16) / 2 - 4, INK.stoneLight);
        }
      }
      drawText(
        ctx,
        i === 0 ? L.hero : "???",
        x + c.w / 2,
        c.y + c.h - 11,
        1,
        i === 0 ? INK.goldLight : INK.stone,
        { align: "center" },
      );
      if (i === this.cursor && (Math.floor(this.t * 4) % 2 === 0 || picked)) {
        const g = picked ? INK.white : INK.gold;
        art.rect(ctx, x - 3, c.y - 3, c.w + 6, 1, g);
        art.rect(ctx, x - 3, c.y + c.h + 2, c.w + 6, 1, g);
        art.rect(ctx, x - 3, c.y - 3, 1, c.h + 6, g);
        art.rect(ctx, x + c.w + 2, c.y - 3, 1, c.h + 6, g);
        drawText(ctx, "1P", x + c.w / 2, c.y - 12, 1, INK.rust, {
          outline: INK.soot,
          align: "center",
        });
      }
    });
    const card = cards.at(0);
    const below = card ? card.y + card.h + 14 : H * 0.7;
    const line = this.chosen >= 0 ? L.ready : this.cursor === 0 ? L.heroLine : L.locked;
    const ink = this.chosen >= 0 ? GOLD : this.cursor === 0 ? INK.sandLight : INK.rust;
    drawText(ctx, line, W / 2, below, fitScale(line, W - 16, this.chosen >= 0 ? 3 : 1), ink, {
      outline: INK.soot,
      align: "center",
    });
    if (this.chosen < 0)
      drawText(ctx, touch() ? "TAP" : "← →  ·  SPACE", W / 2, below + 16, 1, INK.sand, {
        align: "center",
      });
  }

  // The briefing waits for Space; on a short stage it comes in pages.
  private briefPages() {
    const { w, title, head, lines } = this.briefLines();
    const ts = fitScale(title, w, 2);
    const all = [...head, ...lines];
    const box = 9 + GLYPH_H * ts + 8 + 4;
    const room = this.H - Math.round(this.H * 0.06) - box - 30;
    const pages = pagesOf({ heights: all.map(() => GLYPH_H + 5), room });
    return { w, title, ts, all, headCount: head.length, pages };
  }
  private briefChars() {
    const { title, all, pages } = this.briefPages();
    const page = pages.at(this.briefPage) ?? [];
    return (
      (this.briefPage === 0 ? title.length : 0) + page.map((i) => all.at(i) ?? "").join("").length
    );
  }
  private carryOnBrief() {
    if (this.typed < this.briefChars()) {
      this.typed = this.briefChars();
      return;
    }
    if (this.briefPage < this.briefPages().pages.length - 1) {
      this.briefPage++;
      this.typed = 0;
      return;
    }
    this.startPlay();
  }

  private briefing() {
    const { ctx, W, H, L } = this;
    const { w, title, ts, all, headCount, pages } = this.briefPages();
    const page = pages.at(this.briefPage) ?? [];
    const bw = w + 14,
      bx = Math.round((W - bw) / 2),
      by = Math.round(H * 0.06);
    const bh = 9 + GLYPH_H * ts + 8 + page.length * (GLYPH_H + 5) + 4;
    this.frame3(bx, by, bw, bh);
    let left = Math.floor(this.typed);
    const cut = (s: string) => {
      const shown = s.slice(0, Math.max(0, left));
      left -= s.length;
      return shown;
    };
    drawText(ctx, this.briefPage === 0 ? cut(title) : title, bx + 7, by + 8, ts, GOLD, {
      outline: INK.soot,
    });
    let y = by + 8 + GLYPH_H * ts + 8;
    for (const i of page) {
      const ink = i < headCount ? INK.goldLight : i === headCount ? INK.gold : INK.sandLight;
      drawText(ctx, cut(all.at(i) ?? ""), bx + 7, y, 1, ink);
      y += GLYPH_H + 5;
    }
    if (this.typed < this.briefChars()) return;
    const last = this.briefPage >= pages.length - 1;
    const cy = by + bh + 8; // no card of controls under it: the first stretch teaches the keys
    if (Math.floor(this.t * 2) % 2 !== 0) return;
    const more = `${touch() ? "TAP" : "ENTER"} · ${L.more} ${this.briefPage + 1}/${pages.length}`;
    const go = last ? (touch() ? L.tap : L.pressGo) : more;
    drawText(ctx, go, W / 2, cy + 2, fitScale(go, W - 16, 2), GOLD, {
      outline: INK.soot,
      align: "center",
    });
  }

  // The hint up (hints.ts): the key's cap and its word over what asks for it, in the world. On
  // touch the deck's button carries the word, so the word alone is drawn.
  private drawHint() {
    const up = this.hints.up;
    if (!up || !this.fighting()) return;
    const { ctx, L } = this;
    const caps = touch() ? [] : LESSONS[up.lesson].map((k) => nameOf(this.settings.keys[k]));
    const word = L[up.lesson];
    const width = caps.reduce((n, k) => n + textWidth(k) + 9, 0) + textWidth(word);
    let x = Math.max(this.camX + 4, Math.min(this.camX + this.W - width - 4, up.x + 6 - width / 2));
    const y = this.gy - 42;
    for (const k of caps) x += this.keycap(x, y, k) + 3;
    drawText(ctx, word, x, y + 1, 1, INK.goldLight, { outline: INK.soot });
  }

  private warning() {
    const { ctx, W, H, t } = this;
    const y = Math.round(H * 0.36),
      h = 25;
    ctx.globalAlpha = 0.9;
    art.rect(ctx, 0, y, W, h, INK.rust);
    ctx.globalAlpha = 1;
    // Hazard stripes, as diagonal runs of five pixels.
    const run = Math.floor(t * 24) % 10;
    for (const sy of [y, y + h - 4])
      for (let r = 0; r < 4; r++)
        for (let x = -((r + run) % 10); x < W; x += 10) art.rect(ctx, x, sy + r, 5, 1, INK.gold);
    if (Math.floor(t * 4) % 2 === 0 || !this.fx.flash) {
      const s = fitScale(this.map.warning, W - 16, 2);
      drawText(
        ctx,
        this.map.warning,
        W / 2,
        y + Math.round((h - GLYPH_H * s) / 2),
        s,
        INK.goldLight,
        { outline: INK.soot, align: "center" },
      );
    }
  }

  private drawContinue() {
    const { ctx, W, H, L } = this;
    ctx.globalAlpha = 0.7;
    art.rect(ctx, 0, 0, W, H, INK.soot);
    ctx.globalAlpha = 1;
    const { placed } = column({
      pieces: [
        { kind: "text", text: L.continue, max: 3 },
        { kind: "text", text: String(Math.max(0, Math.ceil(this.countdown))), max: 8 },
        { kind: "text", text: touch() ? L.tap : L.press, max: 1, optional: true },
      ],
      top: Math.min(48, Math.round(H * 0.2)), // under the HUD, still in sight
      bottom: H - 8,
      width: W - 16,
      gap: 10,
    });
    const [title, count, prompt] = placed;
    drawPlaced({
      ctx,
      placed: title,
      x: W / 2,
      ink: GOLD,
      look: { outline: INK.soot, align: "center" },
    });
    drawPlaced({
      ctx,
      placed: count,
      x: W / 2,
      ink: INK.goldLight,
      look: { outline: INK.soot, shadow: INK.rust, align: "center" },
    });
    if (Math.floor(this.t * 2) % 2 === 0)
      drawPlaced({
        ctx,
        placed: prompt,
        x: W / 2,
        ink: INK.sandLight,
        look: { outline: INK.soot, align: "center" },
      });
  }

  // The HUD, by its model (arcade/domain/hud.ts): this frame's values go in, the lines to draw
  // come out, each with its slot, its ink and its alpha. The cabinet draws and decides nothing.
  private hudNow() {
    const pickups = this.chapter().pickups;
    this.hudState = feed(
      this.hudState,
      valuesOf({
        words: this.L,
        hero: this.hero,
        lives: this.lives,
        score: this.score,
        degraded: this.degraded,
        skills: { got: pickups.filter((p) => this.got.includes(p)).length, total: pickups.length },
        debt: this.ledger.total(),
        chain: this.chain,
        hits: this.hits.count,
        egg: this.eggs.label(),
        keys: touch() ? undefined : this.keysUsed.size,
        tier: this.hand.tier,
        heat: this.heat,
      }),
      this.t,
    );
    return linesOf(this.hudState, this.t, this.showTier);
  }
  private zones() {
    const hud = frameOf(linesOf(this.hudState, this.t));
    return zonesOf({ width: this.W, height: this.H, hud });
  }

  private hud() {
    const { ctx } = this;
    const lines = this.hudNow();
    const { right, bottom } = frameOf(lines);
    ctx.globalAlpha = 0.9;
    art.rect(ctx, ROW.x, ROW.y, right - ROW.x, ROW.height, INK.soot);
    ctx.globalAlpha = 1;
    let x = ROW.x + ROW.pad;
    // The lines that pop stack under the row, or under the foe's bar while one is up.
    let y = (this.foeBar() ? Math.max(bottom, this.zones().bar.bottom) : bottom) + 2;
    for (const line of lines) {
      ctx.globalAlpha = line.alpha;
      if (line.slot === "row") {
        this.piece(line, x, ROW.y + 2);
        x += widthOfLine(line) + ROW.gap;
      } else if (line.slot === "pop") {
        this.piece(line, ROW.x + ROW.pad, y);
        y += lineStep(line.scale);
      } else this.piece(line, 0, 0);
      ctx.globalAlpha = 1;
    }
  }

  // One piece of the HUD by its kind: words, one head a life, the strip of keycaps.
  private piece(line: Line, x: number, y: number) {
    if (line.kind === "keys") return this.keyStrip();
    if (line.kind === "heads") return this.heads(Number(line.value), x, y, line.fresh);
    drawText(this.ctx, String(line.value), x, y, line.scale, inkOf(line), { outline: INK.soot });
  }

  // Lives: a small head each, hair and headphones; they blink while a change is fresh.
  private heads(count: number, x: number, y: number, fresh: boolean) {
    const { ctx } = this;
    if (fresh && Math.floor(this.t * 6) % 2) return;
    for (let i = 0; i < count; i++) {
      const hx = x + i * HEAD.step;
      art.block(ctx, hx, y, HEAD.width, 6, "#f1bf91");
      art.rect(ctx, hx, y, HEAD.width, 2, "#3a2620");
      art.rect(ctx, hx - 1, y + 2, 1, 2, "#4b4f5a");
      art.rect(ctx, hx + 4, y + 2, 1, 1, INK.soot);
    }
  }

  // The boss's health while it fights, or else the turret's once it is in sight.
  private foeBar() {
    const { boss, turret: tu } = this;
    if (boss && this.phase === "play") return { name: this.map.boss.name, hp: boss.hp / boss.max };
    if (tu && tu.x < this.camX + this.W && this.fighting())
      return { name: this.map.turret.name, hp: tu.hp / tu.max };
    return undefined;
  }
  private drawFoeBar() {
    const foe = this.foeBar();
    if (foe) this.bar(foe.name, foe.hp);
  }

  private bar(name: string, hp: number) {
    const { ctx, W } = this;
    const { bar } = this.zones();
    const x = Math.round((W - bar.width) / 2),
      y = bar.line;
    const fitted = fitText({ text: name, width: W - 16, max: 1 });
    drawText(ctx, fitted.lines.at(0) ?? name, W / 2, bar.name, 1, INK.goldLight, {
      outline: INK.soot,
      align: "center",
    });
    art.rect(ctx, x - 2, y - 2, bar.width + 4, 8, INK.soot);
    art.rect(ctx, x - 1, y - 1, bar.width + 2, 6, INK.gold);
    art.rect(ctx, x, y, bar.width, 4, INK.soot);
    art.rect(ctx, x, y, Math.max(0, Math.round(bar.width * hp)), 4, INK.rust);
    art.rect(ctx, x, y, Math.max(0, Math.round(bar.width * hp)), 1, INK.ember);
  }

  private banner() {
    const b = this.banners.at(0);
    if (!b) return;
    const { ctx, W, H } = this;
    if (b.t > b.dur - 0.3 && Math.floor(b.t * 16) % 2) return;
    // A word or two may shout; a sentence speaks at a smaller size.
    const loud = b.big ? 7 : b.title.length > 16 ? 2 : 3;
    const fitted = fitText({ text: b.title, width: W - 16, max: loud });
    const pop = b.t < 0.07 && fitted.lines.length === 1 ? 1 : 0;
    const top = Math.max(this.zones().banner, b.big ? Math.round(H * 0.3) : 0) - pop * 3;
    drawPlaced({
      ctx,
      placed: { ...fitted, scale: fitted.scale + pop, y: top, height: heightOf(fitted) },
      x: W / 2,
      ink: GOLD,
      look: { outline: INK.soot, shadow: INK.rust, align: "center" },
    });
  }

  // The end screen, on one page: the score and the rank first and large, the facts in one or
  // two columns, then what can go when room runs short: the reviewer's words, the loadout.
  private debrief() {
    const { W, L } = this;
    const bw = Math.min(W - 16, 300),
      bx = Math.round((W - bw) / 2);
    const inner = bw - 16;
    const edges = { left: bx + 8, right: bx + bw - 8 };
    const cols = columnsFor(inner);
    const facts = this.review.length
      ? this.reviewRows({ edges, inner, cols })
      : this.gridRows({
          cells: this.stats()
            .filter(([key]) => key !== L.score)
            .map(([key, value]) => ({ key, value })),
          cols,
          edges,
          step: 1,
          rank: 1,
        });
    const last = Math.max(1, ...facts.map((r) => r.step)) + 1;
    const tail = this.failed ? "" : this.isLast() ? L.congratsLine : L.nextUnlocked;
    const rows: Row[] = [
      this.scoreRow({ step: 0, edges }),
      ...(this.here.beaten ? wrap(this.bestLine(), inner) : []).map((text) => ({
        ...this.textRow({ text, step: 0, x: W / 2, ink: INK.goldLight, align: "center" }),
        rank: 1,
      })),
      ...facts,
      ...this.eggs.reviews().map((text) => ({
        ...this.textRow({ text, step: last, x: W / 2, ink: INK.goldLight, align: "center" }),
        rank: 2,
      })),
      ...(tail ? wrap(tail, inner) : []).map((text) => ({
        ...this.textRow({ text, step: last, x: W / 2, ink: INK.gold, align: "center" }),
        rank: 2,
      })),
      this.loadoutRow({ step: last, x: edges.left, inner }),
    ];
    const step = Math.floor(this.pt / 0.28);
    if (step > this.revealed && this.revealed < last + 1) {
      this.revealed = step;
      this.sound.tick();
    }
    this.fittedBox({
      box: { x: bx, w: bw },
      head: this.headline(),
      sub: clipLine({ text: `${this.map.title} · ${this.chapter().title}`, width: inner }),
      rows,
    });
  }

  // The score and the rank, large, side by side: what a player looks for first.
  private scoreRow({ step, edges }: { step: number; edges: { left: number; right: number } }): Row {
    return {
      height: 10 + GLYPH_H * 2 + 6,
      step,
      draw: (y) => {
        const { ctx, L } = this;
        drawText(ctx, L.score, edges.left, y, 1, INK.sand);
        drawText(ctx, String(this.score).padStart(7, "0"), edges.left, y + 10, 2, GOLD, {
          outline: INK.soot,
        });
        drawText(ctx, L.rank, edges.right, y, 1, INK.sand, { align: "right" });
        drawText(ctx, this.rank(), edges.right, y + 10, 2, GOLD, {
          outline: INK.soot,
          align: "right",
        });
      },
    };
  }

  // Facts as key and value, in one or two columns; `on` brightens the one being talked about.
  private gridRows({
    cells,
    cols,
    edges,
    step,
    rank,
  }: {
    cells: { key: string; value: string; ink?: string; on?: () => boolean }[];
    cols: number;
    edges: { left: number; right: number };
    step: number;
    rank: number;
  }): Row[] {
    const width = (edges.right - edges.left - 8 * (cols - 1)) / cols;
    const rows: Row[] = [];
    for (let i = 0; i < cells.length; i += cols) {
      const line = cells.slice(i, i + cols);
      rows.push({
        height: 10,
        step: step + i / cols,
        rank,
        draw: (y) =>
          line.forEach((cell, c) => {
            const left = edges.left + c * (width + 8);
            const lit = cell.on?.() ?? false;
            if (lit) drawText(this.ctx, ">", left - 6, y, 1, INK.gold);
            drawText(
              this.ctx,
              clipLine({ text: cell.key, width: width - textWidth(cell.value) - 6 }),
              left,
              y,
              1,
              lit ? INK.sandLight : INK.sand,
            );
            drawText(this.ctx, cell.value, left + width, y, 1, cell.ink ?? INK.goldLight, {
              align: "right",
            });
          }),
      });
    }
    return rows;
  }

  // The skills of this chapter, found ones bright: a whole block, the first to go when short.
  private loadoutRow({ step, x, inner }: { step: number; x: number; inner: number }): Row {
    const pickups = this.chapter().pickups;
    const lines = flowOf(
      pickups.map((p, i) => ({
        text: p.name.toUpperCase() + (i < pickups.length - 1 ? " ·" : ""),
        on: this.got.includes(p),
      })),
      inner,
    );
    const rows = [
      this.textRow({ text: this.L.loadout, step, x, ink: INK.khaki }),
      ...lines.map((line) => this.flowRow({ line, step, x })),
    ];
    return {
      height: 4 + rows.reduce((h, r) => h + r.height, 0),
      step,
      rank: 4,
      draw: (y) => {
        let at = y + 4;
        for (const row of rows) {
          row.draw(at);
          at += row.height;
        }
      },
    };
  }

  // A framed box that keeps to one page: rows that do not fit go, the least needed first.
  private fittedBox({
    box,
    head,
    sub,
    rows,
  }: {
    box: { x: number; w: number };
    head: string;
    sub: string;
    rows: Row[];
  }) {
    const { ctx, W, H } = this;
    const inner = box.w - 16;
    const ts = fitScale(head, inner, 2);
    const headHeight = 9 + GLYPH_H * ts + 6 + (sub ? 10 : 0) + 4;
    const top = Math.max(6, Math.round(H * 0.04));
    const room = H - this.endRoom - top - headHeight - 16;
    const kept = keepRows({
      heights: rows.map((r) => r.height),
      ranks: rows.map((r) => r.rank ?? 0),
      room,
    });
    const bh = headHeight + kept.reduce((n, i) => n + (rows.at(i)?.height ?? 0), 0) + 8;
    this.frame3(box.x, top, box.w, bh);
    drawText(ctx, head, W / 2, top + 9, ts, this.failed ? INK.rust : GOLD, {
      outline: INK.soot,
      align: "center",
    });
    if (sub)
      drawText(ctx, sub, W / 2, top + 9 + GLYPH_H * ts + 6, 1, INK.khaki, { align: "center" });
    let y = top + headHeight;
    for (const i of kept) {
      const row = rows.at(i);
      if (!row) continue;
      if (this.revealed > row.step) row.draw(y);
      y += row.height;
    }
  }
  // A framed box with as many rows as fit above the end buttons; more, and pages take turns.
  private pagedBox({
    box,
    head,
    sub,
    rows,
  }: {
    box: { x: number; w: number };
    head: string;
    sub: string;
    rows: Row[];
  }) {
    const { ctx, W, H } = this;
    const inner = box.w - 16;
    const ts = fitScale(head, inner, 2);
    const subs = sub ? wrap(sub, inner) : [];
    const headHeight = 9 + GLYPH_H * ts + 6 + subs.length * 10 + 4;
    const top = Math.max(6, Math.round(H * 0.04));
    const room = H - this.endRoom - top - headHeight - 24;
    const pages = pagesOf({ heights: rows.map((r) => r.height), room });
    const index = this.pageShown({ pages, rows });
    const page = pages.at(index) ?? [];
    const marker = pages.length > 1 ? 10 : 0;
    const bh = headHeight + page.reduce((n, i) => n + (rows.at(i)?.height ?? 0), 0) + 8 + marker;
    this.frame3(box.x, top, box.w, bh);
    drawText(ctx, head, W / 2, top + 9, ts, this.failed ? INK.rust : GOLD, {
      outline: INK.soot,
      align: "center",
    });
    subs.forEach((l, i) =>
      drawText(ctx, l, W / 2, top + 9 + GLYPH_H * ts + 6 + i * 10, 1, INK.khaki, {
        align: "center",
      }),
    );
    let y = top + headHeight;
    for (const i of page) {
      const row = rows.at(i);
      if (!row) continue;
      if (this.revealed > row.step) row.draw(y);
      y += row.height;
    }
    if (pages.length > 1)
      drawText(ctx, `${index + 1}/${pages.length}`, box.x + box.w - 8, top + bh - 9, 1, INK.khaki, {
        align: "right",
      });
  }

  // While the rows come in, the page holding the newest; once all are in, the pages take turns.
  private pageShown({ pages, rows }: { pages: number[][]; rows: Row[] }) {
    if (pages.length < 2) return 0;
    const lastStep = Math.max(0, ...rows.map((r) => r.step));
    const settled = (lastStep + 1) * 0.28 + 2.5;
    if (this.phase === "clear" && this.pt < settled) {
      const newest = rows.findLastIndex((r) => this.revealed > r.step);
      return Math.max(
        0,
        pages.findIndex((p) => p.includes(newest)),
      );
    }
    return Math.floor(Math.max(0, this.pt - settled) / 4) % pages.length;
  }

  // A cleared map's review, short: each metric and its points, the reviewer's words on the
  // one being talked about (dropped first when short of room), then the totals.
  private reviewRows({
    edges,
    inner,
    cols,
  }: {
    edges: { left: number; right: number };
    inner: number;
    cols: number;
  }) {
    const signed = (n: number) => (n < 0 ? `${n}` : `+${n}`);
    const n = this.review.length;
    const spoken = () => this.spokenReview(n);
    const verdicts = this.gridRows({
      cells: this.review.map((r, i) => ({
        key: this.L[REVIEW_LABELS[r.id]],
        value: signed(r.points),
        ink: r.points < 0 ? INK.rust : INK.goldLight,
        on: () => spoken() === i,
      })),
      cols,
      edges,
      step: 1,
      rank: 1,
    });
    const said = this.review.map((r) => wrap(REVIEW[r.id][r.verdict], inner).slice(0, 2));
    const tallest = Math.max(1, ...said.map((lines) => lines.length));
    const after = Math.max(...verdicts.map((r) => r.step)) + 1;
    const quote: Row = {
      height: 6 + tallest * 9,
      step: after,
      rank: 3,
      draw: (y) => {
        art.rect(this.ctx, edges.left, y + 1, edges.right - edges.left, 1, INK.stoneDark);
        (said.at(spoken()) ?? []).forEach((line, i) =>
          drawText(this.ctx, line, edges.left, y + 5 + i * 9, 1, INK.sandLight),
        );
      },
    };
    const totals = this.gridRows({
      cells: [
        { key: this.L.reviewBonus, value: signed(bonusOf(this.review)) },
        { key: this.L.secrets, value: `${this.found.size}/${MOVES.length}` },
      ],
      cols,
      edges,
      step: after + 1,
      rank: 2,
    });
    return [...verdicts, quote, ...totals];
  }
  // While the rows come in, the newest is spoken about; once all are in, each in turn.
  private spokenReview(n: number) {
    const settled = (n + 3) * 0.28 + 1.5;
    if (this.pt < settled) return Math.max(0, Math.min(this.revealed, n) - 1);
    return Math.floor((this.pt - settled) / 3.5) % Math.max(1, n);
  }

  private textRow({
    text,
    step,
    x,
    ink,
    align = "left",
  }: {
    text: string;
    step: number;
    x: number;
    ink: string;
    align?: "left" | "center";
  }): Row {
    return { height: 10, step, draw: (y) => drawText(this.ctx, text, x, y, 1, ink, { align }) };
  }
  private flowRow({
    line,
    step,
    x,
  }: {
    line: { text: string; on: boolean }[];
    step: number;
    x: number;
  }): Row {
    return {
      height: 10,
      step,
      draw: (y) => {
        let at = x;
        for (const it of line)
          at += drawText(this.ctx, it.text, at, y, 1, it.on ? INK.sandLight : INK.stoneDark) + 6;
      },
    };
  }

  // Without a touch deck the end buttons cover the stage's foot, so the debrief keeps clear of it.
  private measureEnd() {
    this.endRoom =
      this.deck.mode === "none" && !this.end.hidden
        ? Math.ceil(this.end.offsetHeight / this.S) + 4
        : 0;
  }

  // Under the floor (controls.ts, playable): the hero, and a word to say sorry.
  // Degraded: the console never stops talking, in the corner, over the ground.
  private consoleSpam() {
    const first = Math.floor(this.t / 1.2);
    [0, 1].forEach((i) => {
      const line = clipLine({ text: SPAM.at((first + i) % SPAM.length) ?? "", width: this.W - 8 });
      drawText(this.ctx, line, 4, this.gy + 6 + i * 8, 1, i === 1 ? TERM.ink : TERM.dim, {
        outline: INK.soot,
      });
    });
  }

  // The cannon's build: what runs, its ETA, and how far along the shot is.
  private buildBar() {
    const stage = this.loopStage();
    if (!stage) return;
    const y = this.gy + 5; // in the ground strip, under the fight, clear of the banners
    const words = clipLine({ text: `${stage.eta} · ${stage.label}`, width: this.W - 8 });
    drawText(this.ctx, words, 4, y, 1, stage.backfire > 0 ? INK.rust : TERM.ink, {
      outline: INK.soot,
    });
    const done = 1 - Math.min(1, this.hero.cooldown / Math.max(0.01, stage.build));
    const width = Math.min(80, this.W - 8);
    art.rect(this.ctx, 4, y + 9, width, 4, INK.soot);
    art.rect(this.ctx, 4, y + 9, Math.round(width * done), 4, done >= 1 ? TERM.ink : TERM.dim);
  }

  // Production going down: slices of the frame torn sideways, and the fault, flickering.
  private tornFrames(t: number) {
    const { ctx, W, H } = this;
    for (let i = 0; i < (this.fx.shake ? 7 : 0); i++) {
      const y = Math.floor(rand(0, H - 8));
      const h = Math.floor(rand(3, 14));
      ctx.drawImage(this.canvas, 0, y, W, h, Math.round(rand(-10, 10)), y, W, h);
    }
    if (Math.floor(t * 10) % 2) return;
    art.rect(ctx, 0, H / 2 - 8, W, 16, TERM.bg);
    const text = this.L.segfault;
    drawText(ctx, text, W / 2, H / 2 - 4, fitScale(text, W - 8, 2), TERM.alert, {
      align: "center",
    });
  }

  private drawTooSmall() {
    const { ctx, W, H, L } = this;
    art.rect(ctx, 0, 0, W, H, this.map.theme.menu);
    const hero = this.sp.hero.at(0);
    const heroHeight = hero ? hero.h * 2 : 0;
    const { placed } = column({
      pieces: [
        { kind: "text", text: `${L.hero}:`, max: 1 },
        { kind: "text", text: L.tooSmallTitle, max: 3 },
        { kind: "text", text: L.tooSmall, max: 1 },
      ],
      top: Math.max(14, H - heroHeight - 190), // the bubble stays near the one who speaks
      bottom: H - heroHeight - 18,
      width: W - 28,
      gap: 6,
    });
    const shown = placed.filter((p) => p !== undefined);
    const first = shown.at(0);
    const last = shown.at(-1);
    if (first && last) {
      const top = first.y - 7,
        bottom = last.y + last.height + 7;
      this.frame3(6, top, W - 12, bottom - top);
      art.rect(ctx, 24, bottom, 6, 3, INK.soot);
      art.rect(ctx, 24, bottom + 3, 3, 3, INK.soot);
    }
    const [speaker, title, words] = placed;
    drawPlaced({ ctx, placed: speaker, x: W / 2, ink: INK.khaki });
    drawPlaced({
      ctx,
      placed: title,
      x: W / 2,
      ink: GOLD,
      look: { outline: INK.soot, align: "center" },
    });
    drawPlaced({ ctx, placed: words, x: W / 2, ink: INK.sandLight });
    if (hero) this.blit(hero.img, 14, H - heroHeight - 6, false, 2);
  }
}
