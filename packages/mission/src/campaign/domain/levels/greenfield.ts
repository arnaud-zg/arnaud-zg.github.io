// OPERATION: GREENFIELD, the morning map. A jungle river at dawn: mud banks, a river to wade
// across, plank bridges, racks swallowed by vines. The boss is rooted: it never hops, it throws
// seed pods and whips thorn vines low and high.
//
// Its rhythm, in four panels (docs/design.md): a calm walk that teaches one key at a time, a
// first lock, a river valley, the turret as the set piece, a second valley, the last lock with the
// PM, then a short breather with a teammate in it and the boss. Every spawn sits on a half bar of
// the song; `pacing.ts` reads the curve and the pacing test holds it.
import type { Tune } from "../../../music/domain/song.ts";
import type { MissionMap } from "../map.ts";
import { beatsOf } from "../pacing.ts";

// Over C, G, Am, F, a hopeful morning walk: the bass groove, the verse, then the chorus.
const music: Tune = {
  step: 0.19,
  groove: [1, 0, 1, 5, 1, 0, 5, 8],
  verse: [
    72, 0, 76, 0, 79, 0, 76, 74, 74, 0, 71, 0, 67, 0, 71, 0, 72, 0, 76, 0, 81, 0, 79, 76, 77, 0, 76,
    0, 74, 0, 72, 0,
  ],
  chorus: [
    79, 0, 79, 81, 79, 0, 76, 0, 74, 0, 74, 76, 74, 0, 71, 0, 76, 0, 76, 79, 81, 0, 84, 0, 81, 0,
    79, 77, 76, 0, 74, 0,
  ],
};
const { bar, half } = beatsOf(music); // 1.52 s and 0.76 s

export const greenfield: MissionMap = {
  id: "greenfield",
  rarity: "rare",
  title: "OPERATION: GREENFIELD",
  time: "DAWN PATROL",
  briefing: [
    "OBJECTIVE: CROSS THE RIVER. OPEN EVERY CRATE, GRAB WHAT FALLS OUT.",
    "INTEL: SOMETHING HAS GROWN ROOTS UPSTREAM. ONE HIT AND YOU ARE DOWN.",
  ],
  warning: "WARNING! DEEP ROOTS AHEAD",
  length: 1900,
  par: 180,
  loot: ["rapid", "spread", "flame"],
  theme: {
    dim: "rgb(8 20 14 / 0.9)",
    ground: { base: "#5e7a34", light: "#8fb04a", dark: "#3c5222", speck: "#2c3a18" },
    ledge: "plank",
    layers: [
      { kind: "canopy", color: "#1c3520", alpha: 0.75, parallax: 0.22, base: 44, amp: 14, seed: 3 },
      { kind: "hills", color: "#2b4c28", alpha: 0.85, parallax: 0.5, base: 18, amp: 8, seed: 9 },
    ],
    bug: ["#6a8f2a", "#b9d65a"],
    robot: ["#7f8a6c", "#aab494", "#4f5841"],
    sweep: ["#d6f07a", "#4f6b1e"],
    volley: ["#6b4a2a", "#a07040"],
    debris: ["#3c5222", "#8fb04a", "#a07040", "#6b3fc4", "#e8c37a", "#b9d65a"],
    plate: ["#56642c", "#8fa04a", "#2f3a18"],
    menu: "#0c160e",
    weather: { kind: "leaves", colors: ["#3f6b2a", "#9cc14a"] },
  },
  music,
  // The plank bridges: steps up to the first valley's ledge crate and the mate, and the second
  // valley's high crate.
  platforms: [
    { x: 690, h: 16, w: 64 },
    { x: 760, h: 30, w: 34 },
    { x: 850, h: 16, w: 60 },
    { x: 1220, h: 18, w: 70 },
    { x: 1290, h: 32, w: 40 },
  ],
  props: [
    { kind: "tree", x: 60 },
    { kind: "reeds", x: 200 },
    { kind: "rack", x: 300 },
    { kind: "tree", x: 700 },
    { kind: "reeds", x: 860 },
    { kind: "tree", x: 1010 },
    { kind: "rack", x: 1420 },
    { kind: "tree", x: 1560 },
    { kind: "reeds", x: 1700 },
  ],
  turret: { name: "THE FLAKY TEST", hp: 46 },
  boss: {
    name: "THE DEPENDENCY TREE",
    art: "tree",
    hp: 150,
    // Rests in bars of the song: a whole bar, then three beats, then half a bar.
    phases: [
      { below: 1, attacks: ["volley", "spawn", "sweepLow"], rest: 1 },
      { below: 0.66, attacks: ["volley", "sweepLow", "sweepHigh", "spawn"], rest: 0.75 },
      { below: 0.3, attacks: ["volley", "sweepLow", "sweepHigh", "spawn", "volley"], rest: 0.5 },
    ],
    split: "TREE SHAKEN: 0 KB!",
    mechanic: {
      kind: "prune",
      packages: [
        { name: "APP", health: 30 },
        { name: "UI-KIT", parent: "APP", health: 24 },
        { name: "UTILS", parent: "APP", health: 24 },
        { name: "LEFT-PAD", parent: "UI-KIT", health: 18 },
        { name: "IS-ODD", parent: "UI-KIT", health: 18 },
        { name: "LODASH", parent: "UTILS", health: 18 },
        { name: "MOMENT", parent: "UTILS", health: 18 },
      ],
    },
  },
  events: [
    // Ki: one crate, one board, one crate, one drone, three bugs a bar apart, a coffee.
    { at: 0, kind: "crate", x: 140 },
    { at: 170, kind: "exercise", x: 210, id: "name-the-context" },
    { at: 240, kind: "crate", x: 250 },
    { at: 310, kind: "prop", id: "coffee", x: 350 },
    { at: 460, kind: "spawn", spawn: { foe: "drone", delay: bar } },
    { at: 640, kind: "spawn", spawn: { foe: "bug", n: 3, gap: bar, delay: half } },
    // Shō: the first lock. Drones, an ambush from behind, bugs on the half bar.
    {
      at: 680,
      kind: "lock",
      x: 720,
      chutes: 1,
      wave: [
        { foe: "drone", n: 2, gap: bar, delay: 2 * bar },
        { foe: "robot", from: "left", delay: 4 * bar },
        { foe: "bug", n: 3, gap: half, delay: 6 * bar },
      ],
    },
    // The river valley: a crate up on the planks, a board, the nitpicker, a teammate.
    { at: 740, kind: "crate", x: 770, h: 30 },
    { at: 780, kind: "exercise", x: 810, id: "matryoshka" },
    { at: 820, kind: "colleague", id: "nitpicker", x: 840 },
    { at: 840, kind: "mate", x: 870, h: 16, gift: "bombs" },
    // Ten: a pincer, then the turret with its drones, the set piece of the map.
    { at: 1080, kind: "spawn", spawn: { foe: "robot" } },
    { at: 1080, kind: "spawn", spawn: { foe: "robot", from: "left", delay: bar } },
    {
      at: 1100,
      kind: "lock",
      x: 1180,
      turret: 1140,
      wave: [{ foe: "drone", n: 3, gap: 2 * bar, delay: 2 * bar }],
    },
    // The second valley: a board, the duck, a high crate and a low one.
    { at: 1200, kind: "exercise", x: 1210, id: "lockers" },
    { at: 1240, kind: "prop", id: "duck", x: 1250 },
    { at: 1280, kind: "crate", x: 1300, h: 32 },
    { at: 1300, kind: "crate", x: 1330 },
    // The last lock, every pattern once, and the PM changes the scope mid-fight.
    {
      at: 1520,
      kind: "lock",
      x: 1580,
      chutes: 1,
      wave: [
        { foe: "robot", n: 2, gap: bar },
        { foe: "bug", n: 4, gap: half, delay: 2.5 * bar },
        { foe: "drone", n: 2, gap: bar, delay: 3.5 * bar },
        { foe: "robot", from: "left", delay: 6 * bar },
      ],
    },
    { at: 1520, kind: "colleague", id: "pm", x: 1550 },
    // The breather: a captive teammate, a keyboard, one last crate, then the roots.
    { at: 1600, kind: "mate", x: 1610, gift: "life" },
    { at: 1640, kind: "prop", id: "keyboard", x: 1660 },
    { at: 1680, kind: "crate", x: 1700 },
    { at: 1900, kind: "boss" },
  ],
};
