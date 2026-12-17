# Difficulty: explicit like a kart race, silent like a good referee

[📚 Docs](README.md) · [Design](design.md) · **Difficulty** · [Screen](screen.md) ·
[Sources](sources.md)

**The game measures how far the player is from a par run, the way a kart race measures the distance
to the leader. One table then hands out help or heat.** Nothing of it shows on screen. The only
switch a player sees is Assist, in the pause menu. Numbers in brackets point to the
[Sources](sources.md).

| Figure | Counts                                                                                        |
| ------ | --------------------------------------------------------------------------------------------- |
| 4      | tiers: Intern, Senior, Staff, Principal                                                       |
| 231 ms | mean simple reaction time of 1,469 people \[19\]                                              |
| 494 ms | mean choice reaction time of 46 young adults \[20\]                                           |
| 360 ms | the shortest telegraph the game shows today, `director.ts:82`, under both when it is a choice |

## What the science and the classics say

| Source                     | What it says                                                                                                                                                                      | What we take                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Hamlet \[12\]              | Games are "boring when they are too easy and frustrating when they are too hard" \[12\]. Hamlet adjusts supply, not the enemies \[12\].                                           | Adjust what the game hands the player first. Crates are our inventory.                                  |
| Left 4 Dead \[13\]         | Intensity rises with damage taken, incapacitation and nearby kills. It decays over time \[13\]. The Director modulates frequency, not amplitude: "pacing, not difficulty" \[13\]. | Two loops: a fast one for amplitude, a slow one for what the world hands out.                           |
| Resident Evil 4 \[14\]     | The game tracked how well players did. Enemies then hit harder and acted more aggressively \[14\]. Capcom never confirmed it \[14\].                                              | Hidden works. Hidden with nothing to show for it is a rumour. The Assist switch is our one honest knob. |
| Celeste \[15\]             | Assist Mode sets game speed, stamina, air dashes and whether you can die \[15\]. The game recommends a first run without it \[15\].                                               | Assist is a pause-menu switch. No icon on the save, no mark on the rank screen.                         |
| Mario Kart Wii \[16\]      | Race position picks the item table \[16\]. Banana and Green Shell lead in first place. Bullet Bill and Lightning peak at the back \[16\].                                         | Position decides the table. The leader gets bananas, the last gets a Bullet Bill.                       |
| Mario Kart 8 \[17\] \[18\] | Mario Kart 8 picks the table by distance to the leader, ten rows from 400 units \[17\]. Deluxe CPUs slow down near the player \[18\].                                             | Distance, not rank, is the input. A ceiling on heat is our CPU slowing down.                            |

## Today: one loop, called heat

`src/director/domain/director.ts` is the whole engine, 127 lines, pure and tested in
`test/mission-director.test.ts`.

| Piece                 | Lines   | What it does                                                                                                                           |
| --------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `HEAT`                | 7-17    | start 0.8, max 1.6, floor 0.7, aims 0.12 above the player, eases 15% a second, gives 0.14 back on a death                              |
| `floorOf`             | 19-20   | the floor rises 0.06 per map cleared and 0.015 per minute played                                                                       |
| `Tracker.skill`       | 26-62   | shots, hits, kills, deaths, blocks and specials, fading by half every 30 s, into one number around 1                                   |
| `heatToward`          | 65-68   | heat eases towards skill plus the margin, clamped between the floor and the max                                                        |
| `tuningOf`            | 77-93   | heat into 11 knobs: fire rate, bullet speed, warn time, extra spawns, boss rest, toughness, shooters 1 to 4, aim jitter, pace, repeats |
| `mercyOf` and `Spots` | 101-115 | a second death in the same spot drops a supply crate, a third calms the heat to the floor, each gives longer safety                    |
| `nextAttack`          | 118-127 | the boss never repeats an attack at ease                                                                                               |

Three things it cannot do. It has no notion of par: a slow, careful player who never dies reads as
skilled and gets more heat. It hands out help only after two deaths in one spot (`mercyOf`, line
101), so a player who dies in three different places gets none. And it has no ceiling per player:
the same `HEAT.max` waits for everyone, so the only way to be kind is to be slow.

## Next: two loops, like a race

```mermaid
flowchart TB
  subgraph fast["Fast loop, every frame: heat (exists today)"]
    acts["shots, hits, kills, deaths"] --> skill["Tracker.skill"] --> heat["heatToward"] --> knobs["tuningOf: fire, bullets, warn, jitter"]
  end
  subgraph slow["NEW: slow loop, at each checkpoint: the ladder"]
    par["seconds vs par at x, deaths, lives"] --> distance["distanceFromPar"] --> tier["LADDER: tier"] --> hand["TUNING[tier]: floor, ceiling, crate odds, trims, safety"]
  end
  hand --> heat
  hand --> crate["what a crate holds"]
  hand --> wave["how a wave is trimmed"]
```

Heat stays the fast loop and keeps every knob it has. The ladder is the slow loop. At each
checkpoint it reads the distance from par. It then sets heat's floor and ceiling, what the next
crate holds, the wave trims and the safe time after a respawn. Decided in
[ADR-001](decisions/ADR-001-heat-fast-ladder-slow.md), with the alternatives.

### Distance from par

The par run is the leader. At camera position `x` on a map of `length` units with a par of `par`
seconds, the leader has used `par * x / length` seconds. The player's distance is:

```text
distance = (seconds - par * x / length) / par   positive is behind, in shares of par
         + 0.2 * deathsOnThisMap                 a death is a fifth of a par behind
         - 0.05 * (lives - 2)                    a spare life is a little ahead
```

A player 27 seconds behind on Greenfield (par 180 s, `greenfield.ts:17`) with one death stands at
0.15 + 0.2 = 0.35: Senior.

### The ladder

| Distance       | Tier      | Reads as                  |
| -------------- | --------- | ------------------------- |
| below -0.10    | Principal | ahead of par, no death    |
| -0.10 to 0.15  | Staff     | on par                    |
| 0.15 to 0.45   | Senior    | behind, or one death      |
| 0.45 and above | Intern    | far behind, or two deaths |

The game reads the tier at a **checkpoint**: a crate or parachute about to fill (our item box), a
respawn, a lock cleared. It moves one row per checkpoint at most, so a bad minute never flips
Principal to Intern in one step. It starts at Staff on map 1 and at the tier the last map ended on
after that.

### What each tier hands out

| Tier      | Heat floor, ceiling | Shortest telegraph | Choice telegraph adds | Safe after respawn | Shooters at once | Foe kinds a wave | Spawns trimmed | Weapon kept on death | Crate odds: weapon, bombs, life, nothing |
| --------- | ------------------- | ------------------ | --------------------- | ------------------ | ---------------- | ---------------- | -------------- | -------------------- | ---------------------------------------- |
| Intern    | 0.70, 0.95          | 550 ms             | 150 ms                | 4.0 s              | 1                | 1                | last of each   | yes                  | 40, 20, 40, 0                            |
| Senior    | 0.70, 1.15          | 450 ms             | 120 ms                | 3.2 s              | 2                | 2                | last of each   | yes                  | 55, 20, 25, 0                            |
| Staff     | 0.90, 1.40          | 380 ms             | 100 ms                | 2.6 s              | 3                | 3                | none           | no                   | 60, 25, 10, 5                            |
| Principal | 1.10, 1.60          | 320 ms             | 80 ms                 | 2.0 s              | 4                | 3                | none           | no                   | 55, 25, 0, 20                            |

A life crate is the Bullet Bill: only the last two tiers ever see one. "Nothing" is the banana: a
Principal opens a crate and finds the skill, the points and no weapon, one time in five. Today every
crate holds a weapon (`combat/domain/weapons.ts:79-81`) and the only life comes from a teammate
(`greenfield.ts:126`).

**Assist** caps the tier at Senior. It adds 200 ms to every telegraph and 1 s to the safe time, and
runs the clock at 85%. It gives one shield per checkpoint: the shield takes the first hit, with the
words WORKS ON MY MACHINE ([Easter eggs](easter-eggs.md)). It is a switch in the pause menu, off by
default, and it leaves no mark on the rank or the share card \[15\].

### Four rules the tables obey

1. **Never punish twice.** A death already costs a life, the chain and the review's incidents row
   (`combat/domain/score.ts:102-110`). So a death never raises heat, never moves the tier up, and at
   Intern and Senior it keeps the weapon. A continue already costs a debt point
   (`canvas.game.ts:2635`), so it never resets the tier.
2. **Floor and ceiling.** The ladder sets both per tier. `floorOf`'s creep per map and minute stays,
   inside the tier's band. The score is never touched (`director.ts:5-6`).
3. **Hidden.** No tier name, no bar, no colour. The player feels a calmer wave or a life in a crate.
   A tester reads it from a debug flag, never from the HUD.
4. **Every knob is monotonic.** Up a tier is never easier on any column. The existing test "every
   knob turns the same way" (`test/mission-director.test.ts`) extends to the ladder.

## Human factors behind the numbers

Woods and colleagues measured a mean simple reaction time of 231 ms across 1,469 participants
\[19\]. They measured a mean choice reaction time of 494 ms across 46 young volunteers \[20\]. A
telegraph that asks one known answer, jump the shockwave, is a simple reaction. A telegraph that
asks which of two, crouch under `sweepLow` or stay down under `sweepHigh`
(`campaign/domain/map.ts:67-70`), is a choice. Today's shortest warn is 360 ms, and 435 ms at full
heat (`director.ts:82`). Both sit below the mean choice time, so only Principal keeps numbers like
these. Intern gets 550 ms plus 150 ms for a choice, 700 ms. That clears the mean with room for the
display and the thumb.

Hick's law: decision time grows with the logarithm of the number of options \[21\]. That is why
Intern waves bring one foe kind and one shooter, and why new foe kinds enter one at a time.

Fitts's law: the time to hit a target falls as the target grows, and on touch the error rate levels
off past a size \[22\]. WCAG 2.5.5 sets that size at 44 by 44 CSS pixels \[23\]. The touch deck's
buttons are 44 px (`arcade/adapters/mission.css:185-186`) and the stick's ring 84 px
(`mission.css:256-257`): already there.

## The file, for G2

`src/director/domain/difficulty.ts`, all tables, no branches, read by `director.ts` and the cabinet:

```ts
export type Tier = "intern" | "senior" | "staff" | "principal";
export const distanceFromPar = (run: {
  seconds: number; x: number; length: number; par: number; deaths: number; lives: number;
}) => number;
export const LADDER: readonly { upTo: number; tier: Tier }[];
export const tierOf = (distance: number, last: Tier | undefined) => Tier; // one row a step
export const TUNING: Record<Tier, {
  heat: { floor: number; ceiling: number };
  warn: number; choiceWarn: number; safe: number;
  shooters: number; kinds: number; trim: number;
  keepWeapon: boolean;
  crate: { weapon: number; bombs: number; life: number; nothing: number }; // sums to 1
}>;
export const ASSIST: { cap: Tier; warn: number; safe: number; speed: number; shield: number };
export const crateOf = (tier: Tier, roll: number) => "weapon" | "bombs" | "life" | "nothing";
export const trimWave = (wave: readonly Spawn[], tier: Tier) => readonly Spawn[];
```

`test/mission-difficulty.test.ts` holds seven facts:

- The example above lands on Senior.
- A tier moves one row per checkpoint.
- Every column is monotonic across tiers.
- The crate odds sum to 1.
- A Principal never draws a life.
- Assist never lets a telegraph under 650 ms.
- A death never moves the tier up.
