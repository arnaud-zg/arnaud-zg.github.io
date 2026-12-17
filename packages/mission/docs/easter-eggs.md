# Easter eggs

[📚 Docs](README.md) · [Design](design.md) · **Easter eggs** · [Publish](publish.md)

**Twenty-two secrets for software engineers and pop culture. Each is an allusion in our own pixels,
notes and words.** The lore holds: bosses are migrations, crates hold a career, colleagues review.
Four rules first, then the catalog. The table is the source of `catalog/eggs.ts`; the cabinet
reports each trigger and `canvas.eggs.ts` plays the payoff.

| Figure | Counts                                     |
| ------ | ------------------------------------------ |
| 22     | eggs in the catalog                        |
| 22     | in the game, each marked "in"              |
| 0      | that punish: an egg gives, or does nothing |
| 0      | copied sprites, sounds or sentences        |

## Rules

1. **Allusion only.** Original art, original notes, original words. A paraphrase that a fan
   recognises, never a line that a lawyer does. The Konami code is a key sequence, not a work
   \[40\].
2. **Never a punishment, never required.** An egg gives points, a laugh or a shortcut. The game is
   complete without it, and the rank is reachable without it.
3. **One per screen.** Two eggs never fire within 5 seconds of each other.
4. **In the lore.** Every egg is something an engineer would say about this codebase, this career,
   or this boss.

## Catalog

| #   | Egg                     | Trigger                                                                                   | Payoff                                                                                                                                                              | Where                          | Status |
| --- | ----------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ |
| 1   | Konami code             | ↑ ↑ ↓ ↓ ← → ← → B A on the page, swipes and two taps on touch (`input/domain/code.ts`)    | the mission starts                                                                                                                                                  | every page                     | in     |
| 2   | Leet o'clock            | the clock reads 13:37 or 04:04 (`levels/index.ts:14-19`)                                  | the rare map, with its note                                                                                                                                         | the title                      | in     |
| 3   | The answer              | any hour at :42                                                                           | the special map, "THE ANSWER TO EVERYTHING"                                                                                                                         | the title                      | in     |
| 4   | Insert coffee           | the pause menu's coin line (`labels.ts:11`)                                               | a smile                                                                                                                                                             | the pause menu                 | in     |
| 5   | kill -9                 | a zombie process gets up again on the night shift (`catalog/foes.ts:33`, `labels.ts:114`) | the second kill sticks                                                                                                                                              | Deep Dive at night             | in     |
| 6   | git push --force        | guard, forward, forward, fire (`combos.ts:21`)                                            | a secret move                                                                                                                                                       | any fight                      | in     |
| 7   | Rubber duck             | the duck prop (`greenfield.ts:116`)                                                       | thrown at a whiteboard, it solves the exercise: rubber duck debugging                                                                                               | Greenfield, Deep Dive          | in     |
| 8   | sudo crate              | one crate per map, stencilled `SUDO`, Staff and Principal only                            | a root token, held until the Monolith's second phase, when the seams show: then 10 s during which every shot on a coupled seam counts in full (`bosses.ts`, `SUDO`) | the first parachute on Ship It | in     |
| 9   | rm -rf /                | the Monolith's last phase, once                                                           | a terminal line types `rm -rf /` then `y/N` for 700 ms, then the planks vanish left to right for 3 s                                                                | Ship It boss                   | in     |
| 10  | Works on my machine     | the Assist shield                                                                         | one hit absorbed, WORKS ON MY MACHINE on the HUD for 2 s                                                                                                            | any map                        | in     |
| 11  | 404 room                | drop through a marked pier plank on Deep Dive                                             | a hidden room titled ROOM NOT FOUND with a crate, and the secret chime                                                                                              | Deep Dive                      | in     |
| 12  | Secret chime            | any secret found                                                                          | a four-note rising arpeggio of ours, over the map's chord                                                                                                           | everywhere                     | in     |
| 13  | git blame               | guard a nit from the nitpicker colleague                                                  | the HUD line GIT BLAME SAYS: YOU. RESOLVED. and 1 debt repaid                                                                                                       | colleagues                     | in     |
| 14  | The old cheat           | type I D D Q D on the title                                                               | gold eyes, infinite ammo for one map, tier forced to Principal, the rank reads CHEATED                                                                              | the title                      | in     |
| 15  | Spotted                 | a foe sees the hero first                                                                 | a "!" over its head and a two-note sting of ours, the edge alert already exists (`3797-3807`)                                                                       | any fight                      | in     |
| 16  | The monolith speaks     | the Monolith under 10% health                                                             | "I'M SORRY DEV, I'M AFRAID I CAN'T MERGE THAT"                                                                                                                      | Ship It boss                   | in     |
| 17  | Dangerous to ship alone | the first teammate freed on a run                                                         | "IT'S DANGEROUS TO SHIP ALONE. TAKE THIS." with the bombs                                                                                                           | first mate                     | in     |
| 18  | The cake                | a crate stencilled CAKE, one per run                                                      | "THE CAKE IS NOT A LIE": 1UP                                                                                                                                        | the breather before a boss     | in     |
| 19  | Nice                    | a map ends on a score ending in 1337, 404 or 42                                           | the debrief line NICE: +1337 and 1,337 points                                                                                                                       | the debrief                    | in     |
| 20  | Night shift on demand   | the Konami code again while paused                                                        | the office hours and night shift rosters swap (`catalog/foes.ts:25-36`)                                                                                             | pause                          | in     |
| 21  | tar -xzvf               | a crate stencilled `TAR`                                                                  | it extracts: three pickups at once, because nobody remembers the flags                                                                                              | any map                        | in     |
| 22  | Friday deploy           | the real clock says Friday after 16:00                                                    | the title note "DEPLOYING ON A FRIDAY? BRAVE." and nothing else                                                                                                     | the title                      | in     |

## The test

`test/mission-eggs.test.ts` holds the facts:

- Every egg fires from its trigger, 22 in all; no two share a trigger.
- No payoff takes: a payoff may only give a label, a chime, an effect, a drop, points or a debrief
  line, never a loss of points, a life, a weapon or time.
- Every string in the catalog passes the banned-text list of famous lines and names. The list lives
  in the domain (`BANNED`, `bannedIn`), beside the labels it guards, so a new label is checked where
  it is written.
- A cheat code never fires while a key is being remapped, nor over a letter an action owns on that
  screen; an egg fires once a run unless the catalog says repeatable; two eggs never fire within 5
  seconds, and a chime alone starts no gap; the sudo window opens only in the named phase.

The catalog lives in `campaign/domain/levels/catalog/eggs.ts`, data and the one decision
(`eggsFiredBy`), like the lore (`catalog/lore.ts`). The cabinet asks it and plays what comes back
through `arcade/adapters/canvas.eggs.ts`.
