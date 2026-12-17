// OPERATION: DEEP DIVE, the night map. A beach under the moon: tide pools, wooden piers, buoys
// and a wreck on the sand, the sea behind. The boss is a rusty tank that leaks: it slams the
// ground, throws barrels, and sprays a jet of water low and high.
//
// Its rhythm, in four panels (docs/design.md): a calm beach with a guest list to read, a first
// lock on the pier with the PM, a tide-pool valley with the architect, the cron job as the set
// piece, the feedback loop's zone where every shot waits for its build, the last lock, then a
// short breather with a captive to free and the boss. Every spawn sits on a half bar of the song;
// `pacing.ts` reads the curve and the pacing test holds it.
import type { Tune } from "../../../music/domain/song.ts";
import type { MissionMap } from "../map.ts";
import { beatsOf } from "../pacing.ts";

// Over C, G, Am, F, slow and wistful, under the moon: the bass groove, the verse, then the chorus.
const music: Tune = {
  step: 0.21,
  groove: [1, 0, 0, 0, 5, 0, 0, 0],
  verse: [
    76, 0, 0, 0, 79, 0, 0, 76, 74, 0, 0, 0, 71, 0, 0, 0, 72, 0, 0, 0, 76, 0, 0, 79, 77, 0, 76, 0,
    72, 0, 0, 0,
  ],
  chorus: [
    84, 0, 83, 0, 79, 0, 76, 0, 79, 0, 0, 0, 74, 0, 0, 0, 76, 0, 79, 0, 81, 0, 84, 0, 81, 0, 79, 0,
    77, 0, 76, 0,
  ],
};
const { bar, half } = beatsOf(music); // 1.68 s and 0.84 s

export const deepDive: MissionMap = {
  id: "deep-dive",
  rarity: "common",
  title: "OPERATION: DEEP DIVE",
  time: "NIGHT SHIFT",
  briefing: [
    "OBJECTIVE: CLEAR THE BEACH. OPEN EVERY CRATE, GRAB WHAT FALLS OUT.",
    "INTEL: SOMETHING IS LEAKING OUT AT SEA, AND IT KEEPS GROWING. ONE HIT AND YOU ARE DOWN.",
  ],
  warning: "WARNING! LEAK DETECTED",
  length: 2200,
  par: 190,
  loot: ["rocket", "flame", "rapid"],
  theme: {
    dim: "rgb(6 10 24 / 0.9)",
    ground: { base: "#cbb98e", light: "#e6d7ae", dark: "#8f7f5a", speck: "#6e6247" },
    ledge: "pier",
    layers: [
      { kind: "hills", color: "#1d2740", alpha: 0.8, parallax: 0.15, base: 34, amp: 12, seed: 7 },
      { kind: "sea", color: "#1e3a5c", alpha: 0.9, parallax: 0.3, base: 14, amp: 2, seed: 1 },
    ],
    bug: ["#c96f4a", "#f0a27a"],
    robot: ["#6f7f8f", "#9fb0c0", "#46525e"],
    sweep: ["#e8faff", "#3f9fd0"],
    volley: ["#8a4a2a", "#c07a4a"],
    debris: ["#3f9fd0", "#e8faff", "#8a4a2a", "#6b3fc4", "#cbb98e", "#9fb0c0"],
    plate: ["#46525e", "#9fb0c0", "#232b33"],
    menu: "#060a18",
    weather: { kind: "rain", colors: ["#3a4a6e", "#8fa4c8"] },
  },
  music,
  // The piers: a low one for the second crate, the first valley's teammate and high crate, the
  // loop zone's teammate.
  platforms: [
    { x: 300, h: 20, w: 70 },
    { x: 850, h: 18, w: 90 },
    { x: 900, h: 34, w: 40 },
    { x: 1470, h: 22, w: 80 },
  ],
  props: [
    { kind: "buoy", x: 90 },
    { kind: "wreck", x: 200 },
    { kind: "rack", x: 600 },
    { kind: "buoy", x: 1020 },
    { kind: "wreck", x: 1240 },
    { kind: "buoy", x: 1700 },
    { kind: "rack", x: 1860 },
  ],
  turret: { name: "THE CRON JOB", hp: 52 },
  boss: {
    name: "THE MEMORY LEAK",
    art: "tank",
    hp: 160,
    // Rests in bars of the song: a whole bar, then three beats, then half a bar.
    phases: [
      { below: 1, attacks: ["sweepLow", "volley", "hop"], rest: 1 },
      { below: 0.66, attacks: ["sweepHigh", "sweepLow", "volley", "spawn"], rest: 0.75 },
      { below: 0.3, attacks: ["hop", "sweepLow", "sweepHigh", "volley", "spawn"], rest: 0.5 },
    ],
    split: "GARBAGE COLLECTED!",
    mechanic: {
      kind: "gc",
      references: [
        { name: "LISTENER", health: 5 },
        { name: "TIMER", health: 5 },
        { name: "CACHE", health: 5 },
      ],
      heal: 4,
      referenced: 0.2,
      sweep: 3,
    },
  },
  events: [
    // Ki: a crate, the guest list, a crate on the pier, the duck, a keyboard, a crate, three bugs
    // a bar apart, one robot.
    { at: 0, kind: "crate", x: 160 },
    { at: 200, kind: "exercise", x: 230, id: "guest-list" },
    { at: 260, kind: "crate", x: 320, h: 20 },
    { at: 310, kind: "prop", id: "duck", x: 350 },
    { at: 360, kind: "prop", id: "keyboard", x: 390 },
    { at: 380, kind: "crate", x: 420 },
    { at: 640, kind: "spawn", spawn: { foe: "bug", n: 3, gap: bar } },
    { at: 720, kind: "spawn", spawn: { foe: "robot", delay: half } },
    // Shō: the first lock on the pier, and the PM changes the scope mid-fight.
    {
      at: 780,
      kind: "lock",
      x: 820,
      chutes: 1,
      wave: [
        { foe: "bug", n: 4, gap: half, delay: 2 * bar },
        { foe: "robot", n: 2, gap: bar, delay: 3 * bar },
        { foe: "drone", delay: 5 * bar },
        { foe: "drone", from: "left", delay: 6 * bar },
      ],
    },
    { at: 780, kind: "colleague", id: "pm", x: 800 },
    // The tide-pool valley: a teammate up on the pier, a high crate, a coffee, a crate, a board,
    // the architect.
    { at: 840, kind: "mate", x: 860, h: 18, gift: "bombs" },
    { at: 880, kind: "crate", x: 908, h: 34 },
    { at: 940, kind: "prop", id: "coffee", x: 960 },
    { at: 980, kind: "crate", x: 1010 },
    { at: 1040, kind: "exercise", x: 1060, id: "shortcut" },
    { at: 1080, kind: "colleague", id: "architect", x: 1110 },
    // Ten: robots from both sides, then the cron job, the set piece of the map.
    { at: 1320, kind: "spawn", spawn: { foe: "robot" } },
    { at: 1320, kind: "spawn", spawn: { foe: "robot", from: "left", delay: bar } },
    {
      at: 1340,
      kind: "lock",
      x: 1420,
      turret: 1380,
      wave: [
        { foe: "robot", n: 2, gap: 2 * bar, delay: 3 * bar },
        { foe: "drone", delay: 4 * bar },
      ],
    },
    // The feedback loop's zone: every shot waits for its build, and four consoles make it faster
    // before the last lock. A crate at the end of the row.
    { at: 1430, kind: "loop", from: 1430, to: 1920 },
    { at: 1430, kind: "exercise", x: 1440, id: "loop-affected" },
    { at: 1460, kind: "mate", x: 1480, h: 22, gift: "life" },
    { at: 1500, kind: "exercise", x: 1520, id: "loop-cache" },
    { at: 1540, kind: "exercise", x: 1560, id: "loop-shard" },
    { at: 1580, kind: "exercise", x: 1600, id: "loop-reload" },
    { at: 1620, kind: "crate", x: 1640 },
    // The last lock, every pattern once, with the cannon.
    {
      at: 1860,
      kind: "lock",
      x: 1920,
      chutes: 1,
      wave: [
        { foe: "drone" },
        { foe: "drone", from: "left", delay: bar },
        { foe: "robot", n: 2, gap: bar, delay: 2 * bar },
        { foe: "robot", from: "left", delay: 5 * bar },
        { foe: "bug", n: 5, gap: half, delay: 6 * bar },
      ],
    },
    // The breather: one last board, a captive teammate, then the leak.
    { at: 1940, kind: "exercise", x: 1950, id: "fibonacci" },
    { at: 1970, kind: "mate", x: 1990, gift: "bombs" },
    { at: 2200, kind: "boss" },
  ],
};
