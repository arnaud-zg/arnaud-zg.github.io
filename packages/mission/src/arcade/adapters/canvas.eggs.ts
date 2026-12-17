// The easter eggs' player. The catalog (campaign/domain/levels/catalog/eggs.ts) decides what an
// event fires; this plays the payoff on the cabinet's stage: a word on the HUD, a chime, a drop, a
// drawing. The cabinet reports each trigger in one call and reads back the few things an egg
// changes: whether the sudo window is open, whether the run is cheated, the HUD's line.
import type {
  Deed,
  Egg,
  EggId,
  Event,
  State,
  Stencil,
} from "../../campaign/domain/levels/catalog/eggs.ts";
import type { MissionMap } from "../../campaign/domain/map.ts";
import type { Sudo } from "../../combat/domain/bosses.ts";
import type { Loot } from "../../director/domain/difficulty.ts";
import type { CodeKey, CodeScreen } from "../../input/domain/code.ts";
import type { Key } from "../../input/domain/controls.ts";
import type { Sound } from "./webaudio.sound.ts";
import {
  EGGS,
  eggsFiredBy,
  FRESH,
  stencilOf,
  WORDS,
} from "../../campaign/domain/levels/catalog/eggs.ts";
import { isRoot, sudoAt } from "../../combat/domain/bosses.ts";
import { codeKeyOf, readCode } from "../../input/domain/code.ts";
import { HOLD } from "../domain/hud.ts";
import * as art from "./canvas.draw.ts";
import { HERO, INK, TERM } from "./canvas.sprites.ts";
import { drawText } from "./pixel.font.ts";

type Pt = { readonly x: number; readonly y: number };
// What the eggs see of the stage and may do to it. Every callback reads or changes one thing.
export type Stage = {
  readonly now: () => number; // game seconds
  readonly frame: () => { ctx: CanvasRenderingContext2D; W: number; gy: number; camX: number };
  readonly map: () => MissionMap;
  readonly hero: () => { x: number; feet: number; facing: 1 | -1; crouch: boolean; dead: number };
  readonly boss: () => { phase: number; ratio: number; x: number; top: number } | undefined;
  readonly crates: () => readonly { x: number; y: number; floor: number; stencil?: Stencil }[];
  readonly screen: () => CodeScreen | undefined; // where a code may be typed now
  readonly waiting: () => boolean; // a row of the keys page waits for its new key
  readonly tier: () => string;
  readonly sound: Pick<Sound, "egg">;
  readonly say: (text: string) => void;
  readonly buzz: () => void; // the start code's rhythm, in the hand
  readonly points: (n: number) => void;
  readonly repay: () => void;
  readonly drop: (kind: Loot, at: Pt) => void;
  readonly crate: (x: number) => void; // a crate on the ground
  readonly solve: (x: number) => void; // the whiteboard there counts as solved
  readonly shift: () => void; // office hours and the night shift swap
};

const PICKUPS: readonly Loot[] = ["bombs", "weapon", "life"]; // tar -xzvf: three at once
const SHOW = { mark: 0.8, room: 6, wipe: 4.4, type: 0.7 } as const; // seconds each drawing lasts
const BOSS_W = 44;

export class Eggs {
  private state: State = FRESH;
  private sudo: Sudo = { held: false };
  private typed: readonly CodeKey[] = [];
  private shown: { text: string; at: number } | undefined; // the HUD's line, from `at`
  private titleNote: string | undefined;
  private lines: string[] = []; // the debrief's
  private cheatMap: string | undefined; // the map the cheat holds on; "next" until it opens
  private chutes = 0; // parachutes dropped on this map
  private given: Stencil[] = []; // stencils painted this run
  private marks: (Pt & { at: number })[] = [];
  private room: { from: number; to: number; height: number; at: number } | undefined;
  private wipe: number | undefined; // when rm -rf started

  constructor(private readonly stage: Stage) {}

  // A new run: everything may fire again.
  run() {
    this.state = FRESH;
    this.sudo = { held: false };
    this.titleNote = undefined;
    this.cheatMap = undefined;
    this.given = [];
  }

  // A map opens: its eggs are its own; the cheat typed on its title holds for it alone.
  enter() {
    const id = this.stage.map().id;
    this.state = { ...this.state, map: id };
    this.cheatMap = this.cheatMap === "next" ? id : this.cheatMap === id ? id : undefined;
    this.chutes = 0;
    this.lines = [];
    this.marks = [];
    this.room = undefined;
    this.wipe = undefined;
  }

  // A key typed on the title or in pause: part of a code, or not.
  type(raw: string, owned: Key | undefined) {
    const screen = this.stage.screen();
    if (!screen) return;
    const key = codeKeyOf({ raw, owned, screen, waiting: this.stage.waiting() });
    if (!key) return;
    const read = readCode(this.typed, key);
    this.typed = read.history;
    if (read.done) this.fire({ kind: "code", code: read.done, screen });
  }

  // A thing done, the nth time, where it happened.
  did(what: Deed, at?: Pt, n = 1) {
    this.fire({ kind: "count", what, n, at });
  }

  // Each frame of a boss fight: the window the sudo token waits for, and the boss's own eggs.
  tick() {
    const b = this.stage.boss();
    if (!b) return;
    const spec = this.stage.map().boss;
    const now = this.stage.now();
    const sudo = sudoAt(this.sudo, { mechanic: spec.mechanic.kind, phase: b.phase, now });
    if (sudo !== this.sudo) {
      this.sudo = sudo;
      this.show(WORDS.rootOpen, now);
    }
    this.fire({
      kind: "boss",
      mechanic: spec.mechanic.kind,
      phase: b.phase,
      phases: spec.phases.length,
      ratio: b.ratio,
      at: { x: b.x + BOSS_W / 2, y: b.top - 10 },
    });
  }

  // The one call: what happened, and every payoff it earns is played.
  fire(event: Event) {
    const now = this.stage.now();
    const { state, eggs } = eggsFiredBy(this.state, event, now);
    this.state = state;
    for (const egg of eggs) this.play(egg, event.at, now);
  }

  // A crate about to fill: the stencil it wears, if any (the roll is the catalog's).
  stencil(x: number, chute: boolean): Stencil | undefined {
    const map = this.stage.map();
    const lastX = Math.max(-1, ...map.events.flatMap((e) => (e.kind === "crate" ? [e.x] : [])));
    const s = stencilOf({
      map: map.id,
      x,
      lastX,
      chute,
      chutes: this.chutes,
      tier: this.stage.tier(),
      roll: Math.random(),
      fired: this.state.fired,
      given: this.given,
    });
    if (chute) this.chutes++;
    if (s) this.given.push(s);
    return s;
  }

  // What the cabinet reads back.
  root() {
    return isRoot(this.sudo, this.stage.now());
  }
  cheated() {
    return this.cheatMap !== undefined && this.cheatMap === this.stage.map().id;
  }
  label() {
    const s = this.shown;
    const now = this.stage.now();
    return s && now >= s.at && now - s.at < HOLD.change + 0.5 ? s.text : undefined;
  }
  note() {
    return this.titleNote;
  }
  reviews(): readonly string[] {
    return this.lines;
  }

  private show(text: string, at: number) {
    this.shown = { text, at };
    this.stage.say(text);
  }

  private play(egg: Egg, at: Pt | undefined, now: number) {
    const { payoff } = egg;
    if (payoff.label) this.show(payoff.label, now + (payoff.labelAfter ?? 0));
    if (payoff.label && egg.trigger.kind === "time") this.titleNote = payoff.label;
    if (payoff.chime) this.stage.sound.egg(payoff.chime);
    if (payoff.points) this.stage.points(payoff.points);
    if (payoff.review) this.lines.push(payoff.review);
    if (payoff.drop && at) this.drop(payoff.drop, at);
    if (payoff.effect) this.effects[payoff.effect](egg.id, at, now);
  }

  private drop(kind: "life" | "bombs" | "pickups", at: Pt) {
    if (kind !== "pickups") return this.stage.drop(kind, at);
    PICKUPS.forEach((loot, i) => this.stage.drop(loot, { x: at.x + (i - 1) * 12, y: at.y }));
  }

  private readonly effects = {
    start: () => this.stage.buzz(),
    solve: (_id, at) => at && this.stage.solve(at.x),
    sudo: () => (this.sudo = { held: true }),
    rmrf: (_id, _at, now) => (this.wipe = now),
    room: (id, _at, now) => {
      const trigger = EGGS.find((egg) => egg.id === id)?.trigger;
      if (trigger?.kind !== "place") return;
      this.room = { from: trigger.from, to: trigger.to, height: trigger.height, at: now };
      this.stage.crate((trigger.from + trigger.to) / 2 - 6);
    },
    repay: () => this.stage.repay(),
    cheat: () => (this.cheatMap = "next"),
    exclaim: (_id, at, now) => at && this.marks.push({ ...at, at: now }),
    shift: () => this.stage.shift(),
  } as const satisfies Record<
    NonNullable<Egg["payoff"]["effect"]>,
    (id: EggId, at: Pt | undefined, now: number) => unknown
  >;

  // ── Drawn on the world, after the hero ───────────────────────────────────────────────────────
  draw() {
    const { ctx, W, gy, camX } = this.stage.frame();
    const now = this.stage.now();
    this.marks = this.marks.filter((m) => now - m.at < SHOW.mark);
    // A marked plank: a dashed gold edge where a room hides, until it is found.
    for (const egg of EGGS)
      if (
        egg.trigger.kind === "place" &&
        egg.trigger.map === this.state.map &&
        !this.state.fired.includes(egg.id)
      )
        for (let x = egg.trigger.from + 2; x < egg.trigger.to - 2; x += 6)
          art.rect(ctx, x, gy - egg.trigger.height - 1, 3, 1, INK.gold);
    // A stencil over a landed crate.
    for (const c of this.stage.crates())
      if (c.stencil && c.floor >= 0)
        drawText(ctx, c.stencil, c.x + 6, c.y - 8, 1, INK.gold, {
          outline: INK.soot,
          align: "center",
        });
    // Someone saw you first: a mark over its head, bobbing.
    for (const m of this.marks) {
      const bob = Math.round(Math.sin((now - m.at) * 20) * 2);
      drawText(ctx, "!", m.x, m.y - 8 + bob, 1, INK.goldLight, {
        outline: INK.soot,
        align: "center",
      });
    }
    // The room that does not exist, under its pier: a frame of terminal green around the dark,
    // its number on the lintel, and the hero and the crate still in view inside it.
    if (this.room && now - this.room.at < SHOW.room) {
      const { from, to, height } = this.room;
      const [top, w] = [gy - height + 1, to - from];
      art.rect(ctx, from, top, w, 1, TERM.dim);
      art.rect(ctx, from, gy - 1, w, 1, TERM.dim);
      art.rect(ctx, from, top, 1, height - 1, TERM.dim);
      art.rect(ctx, to - 1, top, 1, height - 1, TERM.dim);
      art.rect(ctx, from + 2, top + 1, 17, 8, TERM.bg);
      drawText(ctx, "404", from + 4, top + 2, 1, TERM.ink);
    } else this.room = undefined;
    // rm -rf /: a terminal line types, asks, and the planks vanish left to right, then come back.
    if (this.wipe !== undefined && now - this.wipe < SHOW.wipe) {
      const since = now - this.wipe;
      const line = "RM -RF /";
      const typed = line.slice(
        0,
        Math.ceil((Math.min(since, SHOW.type) / SHOW.type) * line.length),
      );
      const ask = since > SHOW.type ? (since > SHOW.type * 2 ? " Y/N? Y" : " Y/N?") : "";
      const cursor = Math.floor(since * 6) % 2 ? "_" : "";
      art.rect(ctx, camX + 2, 14, Math.min(W - 4, 110), 11, TERM.bg);
      drawText(ctx, `${typed}${ask}${cursor}`, camX + 5, 16, 1, TERM.ink);
      if (since > SHOW.type * 2) {
        const share = Math.min(1, (since - SHOW.type * 2) / (SHOW.wipe - SHOW.type * 2));
        const gone = Math.round(W * share);
        for (let x = 0; x < gone; x += 4)
          art.rect(ctx, camX + x, gy, 4, 40 - ((x / 4) % 3), INK.soot);
      }
    } else this.wipe = undefined;
    // A cheat's gold eyes.
    const hero = this.stage.hero();
    if (this.cheated() && !hero.crouch && hero.dead <= 0) {
      const y = hero.feet - HERO.h + 2 + 5; // the sprite's fifth row (canvas.sprites.ts, BODY)
      for (const ex of [7, 10])
        art.rect(ctx, hero.x + (hero.facing === 1 ? ex : 15 - ex), y, 1, 1, INK.gold);
    }
  }
}
