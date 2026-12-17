// OPERATION: SHIP IT, the afternoon map. A desert ruin town under the sun: dunes, palms,
// broken arches to climb on, server racks half sunk in the sand. The boss hops, and every
// landing runs a shockwave along the ground.
//
// Its rhythm, in four panels (docs/design.md): two crates and a race to read, a first lock in the
// ruins, a valley with a board and a teammate, a second lock, production down and the architect,
// the merge conflict as the set piece, then a short breather with a captive to free and the boss.
// Every spawn sits on a half bar of the song; `pacing.ts` reads the curve and the pacing test
// holds it.
import type { Tune } from "../../../music/domain/song.ts";
import type { MissionMap } from "../map.ts";
import { beatsOf } from "../pacing.ts";

// Over C, G, Am, F, punchy and syncopated, in the heat: the bass groove, the verse, then the chorus.
const music: Tune = {
  step: 0.2,
  groove: [1, 1, 0, 1, 0, 5, 1, 8],
  verse: [
    72, 72, 0, 76, 0, 79, 0, 72, 71, 71, 0, 74, 0, 79, 0, 71, 69, 72, 0, 76, 0, 81, 0, 79, 77, 0,
    76, 0, 74, 0, 72, 74,
  ],
  chorus: [
    76, 0, 79, 0, 84, 0, 79, 0, 83, 0, 79, 0, 74, 0, 79, 0, 81, 0, 84, 0, 88, 0, 84, 0, 84, 0, 81,
    0, 77, 0, 79, 0,
  ],
};
const { bar, half } = beatsOf(music); // 1.60 s and 0.80 s

export const shipIt: MissionMap = {
  id: "ship-it",
  rarity: "special",
  title: "OPERATION: SHIP IT",
  time: "HIGH NOON",
  briefing: [
    "OBJECTIVE: CROSS THE DESERT. OPEN EVERY CRATE, GRAB WHAT FALLS OUT.",
    "INTEL: SOMETHING OLD AND HEAVY WAITS PAST THE TOWN. ONE HIT AND YOU ARE DOWN.",
  ],
  warning: "WARNING! LEGACY AHEAD",
  length: 2100,
  par: 180,
  loot: ["rapid", "rocket", "spread"],
  theme: {
    dim: "rgb(27 20 16 / 0.9)",
    ground: { base: "#e8c37a", light: "#f6dea4", dark: "#8a6f3e", speck: "#b89a5a" },
    ledge: "stone",
    layers: [
      { kind: "dunes", color: "#8a6f3e", alpha: 0.45, parallax: 0.2, base: 16, amp: 7, seed: 5 },
      { kind: "skyline", color: "#6e5631", alpha: 0.6, parallax: 0.45, base: 22, amp: 12, seed: 2 },
      { kind: "dunes", color: "#a5844a", alpha: 0.7, parallax: 0.7, base: 8, amp: 4, seed: 11 },
    ],
    bug: ["#c2452d", "#f08a5d"],
    robot: ["#8b8f99", "#b7bbc4", "#5a5e68"],
    sweep: ["#fff3b0", "#ffd447"],
    volley: ["#8b8f99", "#5a5e68"],
    debris: ["#6b3fc4", "#56642c", "#e8c37a", "#b5532c", "#9b72ee", "#b89a5a"],
    plate: ["#b89a5a", "#e8c37a", "#6e5631"],
    menu: "#1b1410",
    weather: { kind: "sand", colors: ["#b89a5a", "#f6dea4"] },
  },
  music,
  // The broken arches: steps up to the first valley's crate and teammate, and the second
  // valley's high crate.
  platforms: [
    { x: 740, h: 18, w: 40 },
    { x: 790, h: 34, w: 34 },
    { x: 870, h: 18, w: 46 },
    { x: 1340, h: 20, w: 46 },
    { x: 1428, h: 36, w: 36 },
  ],
  props: [
    { kind: "palm", x: 70 },
    { kind: "rack", x: 120 },
    { kind: "arch", x: 300 },
    { kind: "rack", x: 980 },
    { kind: "palm", x: 1060 },
    { kind: "rack", x: 1480 },
    { kind: "arch", x: 1560 },
    { kind: "palm", x: 1880 },
    { kind: "rack", x: 1980 },
  ],
  turret: { name: "MERGE CONFLICT", hp: 50 },
  boss: {
    name: "THE MONOLITH",
    art: "monolith",
    hp: 150,
    // Rests in bars of the song: a whole bar, then three beats, then half a bar.
    phases: [
      { below: 1, attacks: ["hop", "spawn", "hop"], rest: 1 },
      { below: 0.66, attacks: ["hop", "volley", "sweepLow"], rest: 0.75 },
      { below: 0.3, attacks: ["hop", "volley", "sweepLow", "sweepHigh", "spawn"], rest: 0.5 },
    ],
    split: "STRANGLER FIG COMPLETE!",
    mechanic: {
      kind: "strangler",
      gateway: 10,
      seams: [
        { name: "NOTIFICATIONS", health: 30 },
        { name: "AUTH", health: 35 },
        { name: "{context}", health: 40 },
        { name: "CORE", health: 45 },
      ],
    },
  },
  events: [
    // Ki: two crates, a race to read, a keyboard, two bugs a bar apart, one robot.
    { at: 0, kind: "crate", x: 150 },
    { at: 0, kind: "crate", x: 236 },
    { at: 260, kind: "exercise", x: 290, id: "race" },
    { at: 300, kind: "prop", id: "keyboard", x: 330 },
    { at: 540, kind: "spawn", spawn: { foe: "bug", n: 2, gap: bar } },
    { at: 620, kind: "spawn", spawn: { foe: "robot", delay: half } },
    // Shō: the first lock in the ruins. Robots, a drone from behind, bugs on the half bar.
    {
      at: 700,
      kind: "lock",
      x: 740,
      chutes: 1,
      wave: [
        { foe: "robot", n: 2, gap: bar, delay: 2 * bar },
        { foe: "drone", from: "left", delay: 4 * bar },
        { foe: "bug", n: 3, gap: half, delay: 5 * bar },
      ],
    },
    // The first valley: a crate on the arch, a board, a teammate, a crate, a second board.
    { at: 760, kind: "crate", x: 800, h: 34 },
    { at: 820, kind: "exercise", x: 850, id: "draw-the-boundary" },
    { at: 860, kind: "mate", x: 880, h: 18, gift: "bombs" },
    { at: 900, kind: "crate", x: 930 },
    { at: 940, kind: "exercise", x: 970, id: "route-the-packet" },
    // A pincer, then the second lock: drones, bugs, an ambush from behind.
    { at: 1180, kind: "spawn", spawn: { foe: "robot" } },
    { at: 1180, kind: "spawn", spawn: { foe: "robot", from: "left", delay: bar } },
    {
      at: 1200,
      kind: "lock",
      x: 1280,
      chutes: 1,
      wave: [
        { foe: "drone", n: 3, gap: bar, delay: bar },
        { foe: "bug", n: 4, gap: half, delay: 4 * bar },
        { foe: "robot", from: "left", delay: 6 * bar },
      ],
    },
    // The second valley: production goes down, a crate, the architect, a high crate, a coffee.
    { at: 1300, kind: "incident", id: "prod-down" },
    { at: 1320, kind: "crate", x: 1360 },
    { at: 1380, kind: "colleague", id: "architect", x: 1410 },
    { at: 1420, kind: "crate", x: 1436, h: 36 },
    { at: 1440, kind: "prop", id: "coffee", x: 1470 },
    // Ten: robots from both sides, then the merge conflict, the set piece of the map.
    { at: 1700, kind: "spawn", spawn: { foe: "robot", n: 2, gap: bar } },
    { at: 1700, kind: "spawn", spawn: { foe: "robot", from: "left", delay: 2 * bar } },
    {
      at: 1720,
      kind: "lock",
      x: 1800,
      turret: 1760,
      wave: [
        { foe: "bug", n: 3, gap: bar, delay: 4 * bar },
        { foe: "drone", delay: 5 * bar },
      ],
    },
    // A hotfix kiosk in the arena, for a run still degraded.
    { at: 1720, kind: "incident", id: "prod-down", x: 1740 },
    // The breather: the nitpicker, a captive teammate, the duck, then the monolith.
    { at: 1820, kind: "colleague", id: "nitpicker", x: 1840 },
    { at: 1860, kind: "mate", x: 1880, gift: "life" },
    { at: 1880, kind: "prop", id: "duck", x: 1900 },
    { at: 2100, kind: "boss" },
  ],
};
