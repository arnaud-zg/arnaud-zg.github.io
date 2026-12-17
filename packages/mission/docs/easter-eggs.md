# Easter eggs

[📚 Docs](README.md) · [Design](design.md) · **Easter eggs** · [Publish](publish.md)

**Twenty-two secrets for software engineers and pop culture. Each is an allusion in our own pixels,
notes and words.** The lore holds: bosses are migrations, crates hold a career, colleagues review.
Four rules first, then the catalog. The table is the source for `catalog/eggs.ts` in G6.

| Figure | Counts                                     |
| ------ | ------------------------------------------ |
| 22     | eggs in the catalog                        |
| 8      | already in the game, marked "in"           |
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

| #   | Egg                     | Trigger                                                                                   | Payoff                                                                                               | Where                      | Status |
| --- | ----------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------- | ------ |
| 1   | Konami code             | ↑ ↑ ↓ ↓ ← → ← → B A on the page, swipes and two taps on touch (`input/domain/code.ts`)    | the mission starts                                                                                   | every page                 | in     |
| 2   | Leet o'clock            | the clock reads 13:37 or 04:04 (`levels/index.ts:14-19`)                                  | the rare map, with its note                                                                          | the title                  | in     |
| 3   | The answer              | any hour at :42                                                                           | the special map, "THE ANSWER TO EVERYTHING"                                                          | the title                  | in     |
| 4   | Insert coffee           | the pause menu's coin line (`labels.ts:11`)                                               | a smile                                                                                              | the pause menu             | in     |
| 5   | kill -9                 | a zombie process gets up again on the night shift (`catalog/foes.ts:33`, `labels.ts:114`) | the second kill sticks                                                                               | Deep Dive at night         | in     |
| 6   | git push --force        | guard, forward, forward, fire (`combos.ts:21`)                                            | a secret move                                                                                        | any fight                  | in     |
| 7   | Rubber duck             | the duck prop (`greenfield.ts:116`)                                                       | thrown at a whiteboard, it solves the exercise: rubber duck debugging                                | Greenfield                 | G6     |
| 8   | sudo crate              | one crate per map, stencilled `SUDO`, Staff and Principal only                            | 10 s during which every shot on a coupled seam counts in full (`bosses.ts:19-21` lifted)             | lock parachutes            | G6     |
| 9   | rm -rf /                | the Monolith's last phase, once                                                           | a terminal line types `rm -rf /` then `y/N` for 700 ms, then the planks vanish left to right for 3 s | Ship It boss               | G6     |
| 10  | Works on my machine     | the Assist shield, or a laptop prop                                                       | one hit absorbed, the words WORKS ON MY MACHINE                                                      | any map                    | G6     |
| 11  | 404 room                | drop through a marked pier plank on Deep Dive                                             | a hidden room titled ROOM NOT FOUND with a crate, and the secret chime                               | Deep Dive                  | G6     |
| 12  | Secret chime            | any secret found                                                                          | a four-note rising arpeggio of ours, over the map's chord                                            | everywhere                 | G6     |
| 13  | git blame               | guard a nit from the nitpicker colleague                                                  | a bubble: "GIT BLAME SAYS: YOU. RESOLVED." and 1 debt repaid                                         | colleagues                 | G6     |
| 14  | The old cheat           | type I D D Q D on the title                                                               | gold eyes, infinite ammo for one map, tier forced to Principal, the rank reads CHEATED               | the title                  | G6     |
| 15  | Spotted                 | a foe sees the hero first                                                                 | a "!" over its head and a two-note sting of ours, the edge alert already exists (`3797-3807`)        | any fight                  | G6     |
| 16  | The monolith speaks     | the Monolith under 10% health                                                             | "I'M SORRY DEV, I'M AFRAID I CAN'T MERGE THAT"                                                       | Ship It boss               | G6     |
| 17  | Dangerous to ship alone | the first teammate freed on a run                                                         | "IT'S DANGEROUS TO SHIP ALONE. TAKE THIS." with the bombs                                            | first mate                 | G6     |
| 18  | The cake                | a crate stencilled CAKE, one per run                                                      | "THE CAKE IS NOT A LIE": 1UP                                                                         | the breather before a boss | G6     |
| 19  | Nice                    | a map ends on a score ending in 1337, 404 or 42                                           | the banner NICE and 1,337 points                                                                     | the debrief                | G6     |
| 20  | Night shift on demand   | the Konami code again while paused                                                        | the office hours and night shift rosters swap (`catalog/foes.ts:25-36`)                              | pause                      | G6     |
| 21  | tar -xzvf               | a crate stencilled `TAR`                                                                  | it extracts: three pickups at once, because nobody remembers the flags                               | any map                    | G6     |
| 22  | Friday deploy           | the real clock says Friday after 16:00                                                    | the title note "DEPLOYING ON A FRIDAY? BRAVE." and nothing else                                      | the title                  | G6     |

## The test, for G6

`test/mission-eggs.test.ts` holds four facts:

- Every egg has a trigger, a payoff and a place.
- No payoff is negative, in points, lives, time or debt.
- No two eggs share a trigger.
- Every string in the catalog passes a banned-text list of famous lines, kept in the test.

The catalog lives in `campaign/domain/levels/catalog/eggs.ts`, data only, like the lore
(`catalog/lore.ts`).
