// The pause menu over the frozen fight: the settings as rows, one line each, moved through with
// the arrows or the stick and flipped with Space, fire or a tap. The keys page gives every action
// a new key. The rows come from arcade/domain/settings.ts; this only draws them and takes the
// presses. Enter, or the pause key, carries on; on the keys page it goes back first.
import type { Key } from "../../input/domain/controls.ts";
import type { MissionLabels } from "../domain/labels.ts";
import type { Row, Settings } from "../domain/settings.ts";
import { ACTIONS, DEFAULT_KEYS, nameOf, remap } from "../../input/domain/controls.ts";
import { column, lineStep } from "../domain/layout.ts";
import { ROWS, rowsOf, toggle } from "../domain/settings.ts";
import * as art from "./canvas.draw.ts";
import { drawPlaced } from "./canvas.layout.ts";
import { GOLD, INK } from "./canvas.sprites.ts";
import { drawText, textWidth } from "./pixel.font.ts";

export type Cabinet = {
  // The stage to draw on, its width, and the band the menu may use: under the HUD, above the ground.
  readonly frame: () => {
    readonly ctx: CanvasRenderingContext2D;
    readonly W: number;
    readonly top: number;
    readonly bottom: number;
  };
  readonly labels: MissionLabels;
  readonly touch: () => boolean;
  readonly upright: () => boolean; // a phone held upright: the rotate hint is worth a line
  readonly settings: () => Settings;
  readonly change: (settings: Settings) => void; // a row flipped, or a key moved
  readonly resume: () => void;
  readonly sound: { tick: () => void; press: () => void; empty: () => void };
  readonly say: (text: string) => void;
};

type Page = "settings" | "keys";
type Item = Row | Key | "reset";
const LABELS: Readonly<Record<Item, keyof MissionLabels>> = {
  sound: "menuSound",
  haptics: "menuHaptics",
  assist: "menuAssist",
  motion: "menuMotion",
  autoFire: "menuAutoFire",
  oneThumb: "menuOneThumb",
  keys: "menuKeys",
  left: "keyLeft",
  right: "keyRight",
  up: "keyAim",
  down: "keyCrouch",
  jump: "keyJump",
  fire: "keyFire",
  bomb: "keyBomb",
  guard: "keyGuard",
  pause: "keyPause",
  start: "keyStart",
  reset: "resetKeys",
};
const isAction = (item: Item): item is Key => ACTIONS.some((action) => action === item);
const isRow = (item: Item): item is Row => ROWS.some((row) => row === item);
const REFUSED = 1.5; // seconds a refused key shows why
const WIDTH = 220; // stage pixels the rows take at most

export class Menu {
  private page: Page = "settings";
  private at = 0;
  private listening = false; // a row waits for its new key
  get waiting() {
    return this.listening; // while it does, no code is read (input/domain/code.ts, codeKeyOf)
  }
  private refused: { by: Key | "kept"; until: number } | undefined;
  private boxes: { y: number; h: number }[] = []; // where each row was drawn, for a tap
  private now = 0;

  constructor(private readonly c: Cabinet) {}

  open() {
    this.page = "settings";
    this.at = 0;
    this.listening = false;
    this.c.say(`${this.c.labels.paused}. ${this.line(0)}`);
  }

  private items(): readonly Item[] {
    return this.page === "keys" ? [...ACTIONS, "reset"] : rowsOf({ touch: this.c.touch() });
  }

  // A row's words: its label, then its state or its key.
  private value(item: Item) {
    const { labels: L } = this.c;
    const s = this.c.settings();
    if (item === "reset") return "";
    if (item === "keys") return ">";
    if (item === "motion") return s.motion === "full" ? L.motionFull : L.motionReduced;
    if (isAction(item)) return nameOf(s.keys[item]);
    return s[item] ? L.on : L.off;
  }
  private line(i: number) {
    const item = this.items().at(i);
    if (!item) return "";
    return `${this.c.labels[LABELS[item]]} ${this.value(item)}`.trim();
  }

  // An action while paused: the arrows move, Space or fire picks, Enter or the pause key leaves.
  press(key: Key) {
    if (this.listening) return;
    const n = this.items().length;
    if (key === "up" || key === "down") {
      this.at = (this.at + (key === "up" ? -1 : 1) + n) % n;
      this.c.sound.tick();
      this.c.say(this.line(this.at));
      return;
    }
    if (key === "jump" || key === "fire") return this.pick(this.at);
    if (key !== "start" && key !== "pause") return;
    if (this.page === "settings") return this.c.resume();
    this.page = "settings";
    this.at = rowsOf({ touch: false }).indexOf("keys");
    this.c.sound.tick();
    this.c.say(this.line(this.at));
  }

  // While a row waits for a key, the next key is the answer: it becomes the action's, unless
  // another action has it or the page keeps it, and then the row says so and waits no more, so
  // Enter still leaves. Escape only changes its mind. True when the key was taken.
  keydown(raw: string) {
    if (!this.listening) return false;
    this.listening = false;
    const action = ACTIONS.at(this.at);
    if (!action || raw.toLowerCase() === "escape") return true;
    const { labels: L } = this.c;
    const result = remap(this.c.settings().keys, action, raw);
    if (result.taken || result.kept) {
      this.refused = { by: result.taken ?? "kept", until: this.now + REFUSED };
      this.c.sound.empty();
      this.c.say(result.taken ? L.takenBy.replace("{name}", L[LABELS[result.taken]]) : L.keptKey);
      return true;
    }
    this.c.change({ ...this.c.settings(), keys: result.map });
    this.c.sound.press();
    this.c.say(this.line(this.at));
    return true;
  }

  private pick(i: number) {
    const item = this.items().at(i);
    if (!item) return;
    const s = this.c.settings();
    if (item === "reset") {
      this.c.change({ ...s, keys: DEFAULT_KEYS });
      this.c.sound.press();
      this.c.say(this.c.labels.resetKeys);
      return;
    }
    if (item === "keys") {
      this.page = "keys";
      this.at = 0;
      this.c.sound.tick();
      this.c.say(`${this.c.labels.menuKeys}. ${this.line(0)}`);
      return;
    }
    if (!isRow(item)) {
      this.listening = true; // an action's row waits for its new key
      this.c.sound.tick();
      this.c.say(this.c.labels.pressKey);
      return;
    }
    this.c.change(toggle(s, item));
    this.c.sound.press();
    this.c.say(this.line(i));
  }

  // A tap on a row picks it; true then. Elsewhere, false: the cabinet carries on.
  tap(at: { x: number; y: number }) {
    const i = this.boxes.findIndex((b) => at.y >= b.y && at.y < b.y + b.h);
    if (i < 0) return false;
    this.at = i;
    this.pick(i);
    return true;
  }

  draw(now: number) {
    this.now = now;
    const { labels: L } = this.c;
    const { ctx, W, top, bottom } = this.c.frame();
    const items = this.items();
    const step = lineStep(1);
    const touch = this.c.touch();
    const hint = this.page === "keys" ? L.keysHint : touch ? L.menuTouch : L.menuHint;
    const { placed } = column({
      pieces: [
        { kind: "text", text: this.page === "keys" ? L.menuKeys : L.paused, max: 3 },
        { kind: "box", height: items.length * step },
        { kind: "text", text: hint, max: 1 },
        touch && this.c.upright()
          ? { kind: "text", text: L.rotate, max: 1, optional: true }
          : undefined,
        { kind: "text", text: L.coin, max: 1, optional: true },
      ],
      top,
      bottom,
      width: W - 16,
      gap: 6,
    });
    const shown = placed.filter((p) => p !== undefined);
    const [first, last] = [shown.at(0), shown.at(-1)];
    if (!first || !last) return;
    ctx.globalAlpha = 0.75;
    art.rect(ctx, 0, first.y - 6, W, last.y + last.height - first.y + 12, INK.soot);
    ctx.globalAlpha = 1;
    const [title, rows, help, rotate, coin] = placed;
    const look = { outline: INK.soot, align: "center" } as const;
    drawPlaced({ ctx, placed: title, x: W / 2, ink: GOLD, look });
    drawPlaced({ ctx, placed: help, x: W / 2, ink: INK.sand, look });
    drawPlaced({ ctx, placed: rotate, x: W / 2, ink: INK.goldLight, look });
    drawPlaced({ ctx, placed: coin, x: W / 2, ink: INK.sandLight, look });
    if (!rows) return;
    const w = Math.min(WIDTH, W - 16),
      x = Math.round((W - w) / 2);
    this.boxes = items.map((_, i) => ({ y: rows.y + i * step, h: step }));
    items.forEach((item, i) => {
      const y = rows.y + i * step;
      const picked = i === this.at;
      if (picked) art.rect(ctx, x - 3, y - 2, w + 6, step, INK.mortar);
      const ink = picked ? GOLD : INK.sandLight;
      drawText(ctx, `${picked ? ">" : " "} ${L[LABELS[item]]}`, x, y, 1, ink);
      const value = this.wordFor(item, picked);
      drawText(ctx, value, x + w - textWidth(value), y, 1, picked ? INK.goldLight : INK.sand);
    });
  }

  // The right-hand word of a row: its value, or what the keys page is waiting for or refused.
  private wordFor(item: Item, picked: boolean) {
    const { labels: L } = this.c;
    if (picked && this.refused && this.now < this.refused.until)
      return this.refused.by === "kept"
        ? L.keptKey
        : L.takenBy.replace("{name}", L[LABELS[this.refused.by]]);
    if (picked && this.listening) return L.pressKey;
    return this.value(item);
  }
}
