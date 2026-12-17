// What stands behind the title: the map's scenery drifting by, and, once the title has been left
// alone, the attract run (campaign/domain/levels/attract.ts). It only draws what the script says.
import type { MissionMap } from "../../campaign/domain/map.ts";
import type { Sprites } from "./canvas.sprites.ts";
import { attractAt, sceneOf } from "../../campaign/domain/levels/attract.ts";
import * as art from "./canvas.draw.ts";
import { HERO, INK } from "./canvas.sprites.ts";

type Stage = {
  readonly ctx: CanvasRenderingContext2D;
  readonly W: number;
  readonly H: number;
  readonly gy: number;
  readonly t: number;
  readonly map: MissionMap;
  readonly ground: HTMLCanvasElement;
  readonly sprites: Sprites;
};

export const drawBehindTitle = (stage: Stage, alone: { idle: number; motion: boolean }) => {
  const { ctx, W, H, t, map } = stage;
  art.rect(ctx, 0, 0, W, H, map.theme.menu);
  const into = attractAt(alone);
  if (into !== undefined) return drawRun(stage, into);
  for (const l of map.theme.layers) art.layer(ctx, l, t * 20, W, H - 10, t);
  art.rect(ctx, 0, H - 10, W, 10, map.theme.ground.base);
};

const drawRun = ({ ctx, W, gy, t, map, ground, sprites }: Stage, into: number) => {
  const { camX, hero, foes, shots, bangs } = sceneOf({ t: into, width: W });
  const cam = Math.round(camX);
  art.scenery(ctx, { map, ground, cam, W, gy, t });
  ctx.save();
  ctx.translate(-cam, 0);
  const painters = {
    bug: (x: number, feet: number) => art.bug(ctx, x, feet - 6, -1, map.theme, t, false),
    robot: (x: number, feet: number) =>
      art.robot(ctx, x, feet - 16, -1, map.theme, t, false, true, false),
    drone: (x: number, feet: number) => art.drone(ctx, x, feet - 6, map.theme, t, false),
  };
  for (const foe of foes) painters[foe.kind](foe.x, gy - foe.lift);
  const sheet = sprites.hero.at(hero.lift > 0 ? 3 : 1 + (Math.floor(t * 10) % 2));
  const [x, feet] = [Math.round(hero.x), Math.round(gy - hero.lift)];
  if (sheet) ctx.drawImage(sheet.img, x, feet - sheet.h + 2);
  art.arm(ctx, {
    x: x + HERO.shoulder.x,
    y: feet - HERO.h + 2 + HERO.shoulder.y,
    angle: hero.aim === "up" ? -Math.PI / 2 : 0,
    gold: false,
    flash: hero.firing,
  });
  for (const shot of shots) art.rect(ctx, shot.x, gy - shot.lift, 2, 2, INK.goldLight);
  for (const bang of bangs) {
    art.disc(ctx, bang.x, gy - bang.lift, 4 + bang.age * 6, bang.age < 0.5 ? INK.gold : INK.rust);
    if (bang.age < 0.5) art.disc(ctx, bang.x, gy - bang.lift, 3, INK.goldLight);
  }
  ctx.restore();
};
