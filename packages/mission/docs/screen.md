# Screen and onboarding: show what changed, teach by doing

[📚 Docs](README.md) · [Design](design.md) · [Difficulty](difficulty.md) · **Screen** ·
[Sources](sources.md)

**The screen shows what changed in the last two seconds and the world shows the rest.** The game
teaches each key at the moment the player needs it, once. Every effect that can hurt someone has a
switch. Numbers in brackets point to the [Sources](sources.md).

| Figure     | Counts                                                                                 |
| ---------- | -------------------------------------------------------------------------------------- |
| 11         | HUD elements drawn during a fight today, `canvas.game.ts:4777-4833` and `3817-3835`    |
| 3          | stay in view: lives, the weapon with its ammo, bombs. The rest shows when it changes   |
| 43 → 11 px | stage height the HUD takes on an iPhone SE held upright, of 227: 19% before, 4.8% now  |
| 0          | settings a player can change today: sound is the only switch, `canvas.game.ts:815-822` |

## Why less

Working memory holds little, and briefly \[24\]. Cognitive load theory names three loads: what the
task needs, what the presentation adds, what builds lasting knowledge \[24\]. Every number on screen
that drives no decision is the second kind. Dead Space pushed its interface into the world \[25\]
\[26\]. The health bar is a tube along the suit's spine. Ammo sits on the weapon. Menus are
holograms the character projects \[26\]. The Chalmers thesis names the design space, from
non-diegetic overlays to elements the fiction explains \[25\]. Pixel art has no spine tube, but it
has an aura: the hero already burns at full energy (`arcade/domain/finale.ts:44-47`).

Four rules:

1. **Only what changed.** An element appears when its value changes and fades 2 s later.
2. **Always on: what a decision needs now.** Lives, the weapon and its ammo, bombs. Three things.
3. **One screen, iPhone SE.** 375 by 667 points \[27\]. With the deck under the stage, the stage is
   187 by 227 stage pixels at scale 2 (`input/domain/controls.ts:47-63`). Every screen fits that.
4. **No number that drives no decision.** The score is for the review. The debt is for the review.

## Today's HUD, element by element

| Element                 | Lines                    | Drives a decision now?        | Verdict                                                                 |
| ----------------------- | ------------------------ | ----------------------------- | ----------------------------------------------------------------------- |
| SCORE, 7 digits         | `4756-4758`, `4784`      | no                            | fade: shows while it climbs and for 2 s after, with its total           |
| ARMS letter and ammo    | `4752-4755`, `4785`      | yes, when to switch or ration | keep, and drop `P --`: the pistol needs no counter                      |
| BOMB count              | `4759`, `4785`           | yes                           | keep                                                                    |
| Lives, one head each    | `4787-4793`              | yes                           | keep                                                                    |
| SKILLS x/y              | `4794-4802`              | no                            | fade: 2 s after a crate unlocks one                                     |
| DEBT n                  | `4760-4761`, `4803-4813` | no                            | fade: 2 s when it grows, with its total; the banner says the step       |
| Chain X multiplier      | `4814-4815`              | yes, keep the chain alive     | fade: 2 s after the last kill, by the one rule                          |
| HITS counter            | `4816-4817`              | yes                           | fade: 2 s after the last blow, by the one rule                          |
| EN energy bar and label | `4818-4832`              | yes, can I afford a move      | replace: the hero's outline glows with energy, the aura at full, no bar |
| Key strip, 8 keycaps    | `3762`, `3817-3835`      | only while learning           | fade: 2 s after a key is first used, 2 s after a pause                  |
| Turret and boss bar     | `4836-4859`              | yes for the boss              | keep for the boss, show the turret's only while it takes a hit          |

Three stay: lives, ammo, bombs. The chain and the hits follow the one rule like the rest, so the
cabinet holds no case per element: `arcade/domain/hud.ts` decides, the cabinet draws. The dark HUD
box, 33 px plus 8 for energy at `4782` and `4822`, becomes one row of 11 px.

Four elements already follow the rule:

- the "GO" arrow shows for 3 s after a lock clears (`3768-3778`)
- the edge alert blinks only while a foe is off screen (`3797-3807`)
- banners show one at a time (`4861-4878`)
- the console spam and the build bar exist only during their mechanic (`3785-3786`)

## The other screens

| Screen   | Lines         | Today                                                                         | Verdict                                                                              |
| -------- | ------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Boot     | `4344-4396`   | a made-up system badge types in                                               | keep, it is 3 s and skippable                                                        |
| Title    | `4399-4436`   | up to 9 pieces: rarity, note, hero, plate, chapter, time, rotate, press, coin | 5 pieces at most on one screen. Rotate and coin go to the pause menu                 |
| Brief    | `4584-4675`   | pages of text and a controls card with 8 keys                                 | one page, two lines. The keys are taught in the first 400 units (below)              |
| Pause    | `4295-4328`   | PAUSED and "press Enter"                                                      | the settings live here: sound, vibration, Assist, motion, auto-fire, one thumb, keys |
| Continue | `4704` onward | a 10 s countdown                                                              | keep                                                                                 |
| Debrief  | `4882-4922`   | score, rank, review rows, loadout, on one page                                | keep, it already drops rows that do not fit. One line more when a best score falls   |

## Teach by doing

Miyamoto built World 1-1 so players "gradually and naturally understand what they're doing" and then
"start to play more freely" \[35\]. The Mega Man X intro stage is the other classic of a level that
teaches without a word \[36\]. Hayashida's first panel, the ki, is the safe place where the player
meets a mechanic before the game tests it \[31\].

The first 400 units of Greenfield are that panel. Today they already hold the right objects
(`greenfield.ts:93-98`). What they lack is one key shown at its moment, once, in place of the
controls card.

| Moment                             | Line | Move taught   | Hint, once, 3 s  | Why here                                       |
| ---------------------------------- | ---- | ------------- | ---------------- | ---------------------------------------------- |
| the hero's first step              | 92   | move          | `← →`            | nothing else asks yet                          |
| a crate 140 units in               | 93   | fire, pick up | `S`              | nothing shoots back yet                        |
| one drone, high                    | 94   | aim up        | `↑`              | one foe, one kind, one answer                  |
| the first exercise                 | 95   | pick, answer  | `↑ ↓ SPACE`      | already labelled (`labels.ts:96`)              |
| three bugs on the ground           | 97   | crouch, jump  | `↓` then `SPACE` | bugs are low and slow, `catalog/foes.ts:13`    |
| a coffee on the ground             | 98   | grab, throw   | `↓ + S`          | already labelled (`labels.ts:139-140`)         |
| lock 1, the first shot at the hero | 99   | guard         | `F`              | the first time a block matters                 |
| a shot taken while guarding        | 99   | parry         | nothing          | the PARRY word is the lesson (`labels.ts:145`) |

Bomb, pause and the secret moves are not taught. Bomb appears on the HUD with its count and is
found. Pause is on the deck and on `P`. The moves stay secret, as `combos.ts:2-4` wants. G5 built it
in `arcade/domain/hints.ts`: a hint is the key's cap and its word over the thing that asks for it,
one at a time, gone after the key's first use or 3 s, and a key already used is never taught. Since
G4 re-timed the map, the drone, the bugs and the lock sit at 460, 640 and 680 units: the stretch
that teaches is the ki panel up to the first lock, and the first 400 units teach move and fire.

## Everyone plays

Two guideline sets, one from the community \[37\] and one from Xbox \[38\], against what the code
does today. Levels are the community set's own: basic, intermediate, advanced.

| Guideline                                                        | Source                 | Today                                                                                 | Gap, and the PR                                            |
| ---------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Allow controls to be remapped (basic)                            | \[37\], XAG 107 \[38\] | one fixed table, `input/domain/controls.ts:7-18`                                      | a remap table in `controls.ts`, a pause page for it: G5    |
| Controls as simple as possible, or a simpler alternative (basic) | \[37\]                 | 8 keys. Holding fire already fires on its own (`canvas.game.ts:2180`), nobody is told | a one-thumb mode: stick plus auto-fire, jump on tap: G5    |
| Avoid repeated inputs (intermediate)                             | \[37\]                 | fire repeats while held                                                               | none, say so in the pause menu                             |
| Include an option to adjust the game speed (basic)               | \[37\]                 | none                                                                                  | Assist runs at 85%, a speed line in the pause menu: G2, G5 |
| Alter difficulty during gameplay, or adaptive (intermediate)     | \[37\], XAG 108 \[38\] | adaptive heat, no switch                                                              | Assist in pause: G2                                        |
| Interactive elements large and well spaced on touch (basic)      | \[37\], 44 px \[23\]   | buttons 44 px, ring 84 px (`mission.css:185-186`, `256-257`)                          | none                                                       |
| No essential information by a fixed colour alone (basic)         | \[37\], XAG 103 \[38\] | beams by shape and height, alerts with a "!" (`3797-3807`), debt in rust only         | debt leaves the HUD: G3                                    |
| Option to turn off background movement (intermediate)            | \[37\], XAG 117 \[38\] | weather off under reduced motion only (`3840`), shake off the same way (`3752`)       | a motion switch in pause, independent of the OS: G5        |
| Avoid sudden unexpected movement (advanced)                      | \[37\], XAG 118 \[38\] | the finale implodes in one white frame (`finale.ts:5`), the boot badge shakes         | the white frame goes under the motion switch: G5           |
| Haptics with a switch                                            | XAG 110 \[38\]         | haptics follow the mute button (`472`), no switch of their own                        | a haptics switch: G5                                       |
| Pause anywhere                                                   | \[37\]                 | `P`, the deck button on touch only (`1070`), auto-pause on blur (`678-679`)           | the pause button on every pointer: G5                      |
| Reduced motion still gets a game                                 | \[41\], \[42\]         | a still loadout with "Play anyway" replaces the whole game (`529`, `3702-3715`)       | play with motion off by default instead: G5                |

The last row is the biggest gap. A visitor who asked their system for less motion gets a page of
text instead of the game. The switch should remove the shake, the weather, the flashing and the
white frame, and leave the game.
