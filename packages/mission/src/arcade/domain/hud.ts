// What the fight's HUD shows and for how long, from the game's changes (ADR-003). Three things
// always: lives, the weapon with its ammo, bombs. Everything else appears when its value changes
// and fades two seconds later. The cabinet feeds the values once a frame and draws the lines it
// gets back; no rule about what shows lives there. Times in seconds, sizes in stage pixels.
import type { WeaponId } from "../../combat/domain/weapons.ts";
import type { Tier } from "../../director/domain/difficulty.ts";
import type { stripOf } from "../../input/domain/controls.ts";
import type { MissionLabels } from "./labels.ts";
import type { Piece } from "./layout.ts";
import { multiplierOf } from "../../combat/domain/score.ts";
import { WEAPONS } from "../../combat/domain/weapons.ts";
import { FONT, widthOf } from "./layout.ts";

export const HOLD = { change: 2, life: 3.5, fade: 0.3 } as const; // on screen after a change; a life, longer; the fade at the end

export type Rule = "always" | "change" | "debug"; // always drawn; drawn while it changes; drawn behind ?tier only
export type Kind = "text" | "heads" | "keys"; // how the cabinet draws it: words, one head a life, keycaps
export type Slot = "row" | "pop" | "foot"; // the one row at the top; lines that pop under it; along the ground
export type Ink = "sand" | "sandLight" | "gold" | "goldLight" | "rust" | "shine";
// Every element the fight may draw, in drawing order.
const IDS = [
  "lives",
  "arms",
  "bombs",
  "score",
  "skills",
  "debt",
  "chain",
  "hits",
  "egg",
  "keys",
  "tier",
] as const;
export type Id = (typeof IDS)[number];

type Element = {
  readonly rule: Rule;
  readonly kind: Kind;
  readonly slot: Slot;
  readonly ink: Ink;
  readonly scale: 1 | 2;
  readonly hold: number; // seconds a change keeps it on screen, or lit when it is always on
};
const element = (rule: Rule, slot: Slot, ink: Ink, more: Partial<Element> = {}): Element => ({
  rule,
  slot,
  ink,
  kind: "text",
  scale: 1,
  hold: HOLD.change,
  ...more,
});

// What each is: its rule, where it sits, how it is drawn. The tier and the heat exist here
// behind the flag only; nothing the player cannot act on has a row.
export const ELEMENTS: Readonly<Record<Id, Element>> = {
  lives: element("always", "row", "sandLight", { kind: "heads", hold: HOLD.life }),
  arms: element("always", "row", "gold"),
  bombs: element("always", "row", "gold"),
  score: element("change", "pop", "sandLight"),
  skills: element("change", "pop", "sandLight"),
  debt: element("change", "pop", "rust"),
  chain: element("change", "pop", "shine", { scale: 2 }),
  hits: element("change", "pop", "goldLight"),
  egg: element("change", "pop", "goldLight"),
  keys: element("change", "foot", "sandLight", { kind: "keys" }),
  tier: element("debug", "pop", "sand"),
};

export type Value = string | number | undefined; // words, a count, or nothing to draw
export type Values = Readonly<Record<Id, Value>>;

// What the cabinet knows this frame, as the HUD words it.
export type Fight = {
  readonly words: Pick<
    MissionLabels,
    "arms" | "bombs" | "score" | "skills" | "debt" | "hits" | "objectObject"
  >;
  readonly hero: { readonly weapon: WeaponId; readonly ammo: number; readonly bombs: number };
  readonly lives: number;
  readonly score: number;
  readonly degraded: boolean; // an incident left unfixed: the score reads [OBJECT OBJECT]
  readonly skills: { readonly got: number; readonly total: number };
  readonly debt: number;
  readonly chain: number;
  readonly hits: number;
  readonly egg: string | undefined; // the last easter egg's words (catalog/eggs.ts), while they hold
  readonly keys: number | undefined; // keys a keyboard player has used so far; undefined on touch
  readonly tier: Tier;
  readonly heat: number;
};

// The pistol needs no counter; a chain or a run of hits under two is nothing to show.
export const valuesOf = (f: Fight): Values => ({
  lives: f.lives,
  arms:
    f.hero.weapon === "pistol"
      ? `${f.words.arms} ${WEAPONS.pistol.letter}`
      : `${f.words.arms} ${WEAPONS[f.hero.weapon].letter} ${String(Math.ceil(f.hero.ammo)).padStart(3, "0")}`,
  bombs: `${f.words.bombs} ${String(f.hero.bombs).padStart(2, "0")}`,
  score: f.degraded ? f.words.objectObject : `${f.words.score} ${String(f.score).padStart(7, "0")}`,
  skills: `${f.words.skills} ${f.skills.got}/${f.skills.total}`,
  debt: f.debt > 0 ? `${f.words.debt} ${f.debt}` : undefined,
  chain: f.chain >= 2 ? `X${multiplierOf(f.chain)}` : undefined,
  hits: f.hits >= 2 ? `${f.hits} ${f.words.hits}` : undefined,
  egg: f.egg,
  keys: f.keys,
  tier: `${f.tier} ${f.heat.toFixed(2)}`,
});

type Seen = { readonly value: Value; readonly changedAt: number };
export type Hud = Readonly<Partial<Record<Id, Seen>>>; // {} before the first frame

// This frame's values against the last: one that differs restarts its element's hold. The
// first frame is the baseline, not a change: a map opens on the three, and the rest wait for
// something to happen.
export const feed = (hud: Hud, values: Values, now: number): Hud => {
  const next: Partial<Record<Id, Seen>> = {};
  for (const id of IDS) {
    const seen = hud[id];
    const value = values[id];
    const changedAt = seen === undefined ? -Infinity : seen.value === value ? seen.changedAt : now;
    next[id] = { value, changedAt };
  }
  return next;
};

// Shows an element again without a change in its value: the key strip after a pause.
export const mark = (hud: Hud, id: Id, now: number): Hud => {
  const seen = hud[id];
  return seen ? { ...hud, [id]: { ...seen, changedAt: now } } : hud;
};

export type Line = {
  readonly id: Id;
  readonly kind: Kind;
  readonly slot: Slot;
  readonly value: string | number;
  readonly alpha: number; // 1, then down to 0 over the last HOLD.fade seconds of a hold
  readonly fresh: boolean; // changed within its hold: an always-on element is drawn lit
  readonly ink: Ink;
  readonly scale: 1 | 2;
};

// What to draw now: the three always, what changed within its hold, and the tier behind the flag.
export const linesOf = (hud: Hud, now: number, debug = false): readonly Line[] =>
  IDS.flatMap((id) => {
    const { rule, kind, slot, ink, scale, hold } = ELEMENTS[id];
    const seen = hud[id];
    if (seen?.value === undefined || (rule === "debug" && !debug)) return [];
    const left = hold - (now - seen.changedAt);
    const fresh = left > 0;
    if (rule === "change" && !fresh) return [];
    const line: Line = {
      id,
      kind,
      slot,
      value: seen.value,
      alpha: rule === "change" ? Math.min(1, left / HOLD.fade) : 1,
      fresh,
      ink: fresh && rule === "always" ? "goldLight" : ink,
      scale,
    };
    return [line];
  });

// The one row: words 7 pixels tall with two above and two below, 11 in all, under 5% of an
// iPhone SE held upright (227 stage pixels). Heads are 6 wide and 8 apart, with room for three
// at least so the row never jumps; the row's pieces sit 6 apart.
export const ROW = { x: 2, y: 0, height: FONT.height + 4, pad: 4, gap: 6 } as const;
export const HEAD = { width: 6, step: 8, least: 3 } as const;

export const widthOfLine = (line: Line) =>
  line.kind === "heads"
    ? Math.max(HEAD.least, Number(line.value)) * HEAD.step - (HEAD.step - HEAD.width)
    : widthOf({ text: String(line.value), scale: line.scale });

// The row's box, which the boss bar and the banners stay clear of (layout.ts, zonesOf).
export const frameOf = (lines: readonly Line[]) => {
  const row = lines.filter((line) => line.slot === "row");
  const inner =
    row.reduce((sum, line) => sum + widthOfLine(line), 0) + Math.max(0, row.length - 1) * ROW.gap;
  return { right: ROW.x + ROW.pad * 2 + inner, bottom: ROW.y + ROW.height };
};

// Energy on the hero's own outline instead of a bar: the outline pixels light from the feet up
// to the share of energy in hand, every other one so the sprite stays readable. With enough for
// every special the flame (finale.ts) takes over.
export const litOf = ({
  edge,
  height,
  share,
}: {
  edge: readonly { readonly x: number; readonly y: number }[];
  height: number;
  share: number;
}) => edge.filter((p, i) => share > 0 && i % 2 === 0 && p.y >= height * (1 - share));

// The title screen's column, five pieces at most (screen.md): one line of small print, the note
// when there is one and else the rarity; the lead with the hero; the plate; the chapter; the
// press. The rotate hint and the coin line moved to the pause menu.
export const TITLE_PIECES = 5;
export const titlePiecesOf = ({
  top,
  lead,
  plate,
  chapter,
  press,
}: {
  top: string;
  lead: number;
  plate: number;
  chapter: string;
  press: string;
}): readonly Piece[] => [
  { kind: "text", text: top, max: 1, optional: true },
  { kind: "box", height: lead },
  { kind: "box", height: plate },
  { kind: "text", text: chapter, max: 2 },
  { kind: "text", text: press, max: 2 },
];

// The strip of keycaps on a stage this narrow: while it does not fit, the keys the first stretch
// teaches in the world go (hints.ts), the pause key never: nothing else on the stage names it.
export const CAP = { pad: 6, gap: 3, after: 8 } as const; // a cap around its key, to its word, to the next cap
const DROPS = ["keyAim", "keyCrouch", "keyMove", "keyJump", "keyGuard", "keyFire", "keyBomb"];
export const stripFor = ({
  keys,
  words,
  room,
}: {
  keys: ReturnType<typeof stripOf>;
  words: MissionLabels;
  room: number;
}) => {
  const width = (some: readonly (typeof keys)[number][]) =>
    some.reduce(
      (n, [cap, word]) =>
        n + widthOf({ text: cap }) + CAP.pad + CAP.gap + widthOf({ text: words[word] }) + CAP.after,
      -CAP.after,
    );
  const kept = DROPS.reduce<readonly (typeof keys)[number][]>(
    (some, drop) => (width(some) > room ? some.filter(([, word]) => word !== drop) : some),
    keys,
  );
  return { keys: kept.map(([cap, word]) => [cap, words[word]] as const), width: width(kept) };
};
