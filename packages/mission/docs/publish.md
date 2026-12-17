# Publish the mission

[📚 Docs](README.md) · [Screen](screen.md) · **Publish** · [Stack plan](stack.md)

**What a publishable game has, how to playtest it, how to measure the frame budget, and how to build
the one visible hint.** Four tasks:

- [Check the game is publishable](#check-the-game-is-publishable)
- [Run a playtest](#run-a-playtest)
- [Check the frame budget](#check-the-frame-budget)
- [Build the footer hint](#build-the-footer-hint)

Numbers in brackets point to the [Sources](sources.md).

## Check the game is publishable

Each line names what exists today, with its line in `src/arcade/adapters/canvas.game.ts`, and the
pull request that adds the rest ([Stack plan](stack.md)).

| Item                    | Today                                                   | Done when                                                                                                   | PR  |
| ----------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --- |
| Attract screen          | the title waits (`4399-4436`)                           | after 20 s idle, a 15 s scripted run plays behind the title, then the title returns                         | G7  |
| Pause and settings      | PAUSED and a hint (`4295-4328`), sound on `M` (`969`)   | pause holds sound, vibration, Assist, motion, auto-fire, one thumb, keys. `P` and the pause button open it  | G5  |
| Progress saved          | nothing. Only the site's theme is read (`524`)          | `localStorage` key `mission`, a zod schema beside `zod.data.ts`: best score per map, maps cleared, settings | G7  |
| End screen share        | an image and a message, `web.share.ts`                  | keep, and the card says the map and the rank                                                                | in  |
| Reduced motion          | a still loadout with "Play anyway" (`529`, `3702-3715`) | the game, with motion off                                                                                   | G5  |
| 60 fps on an iPhone SE  | not measured                                            | 95% of frames under 16.7 ms over a 3-minute run, measured as below                                          | G7  |
| Difficulty for everyone | heat (`director.ts`)                                    | the ladder and Assist ([Difficulty](difficulty.md))                                                         | G2  |
| HUD diet                | 11 elements ([Screen](screen.md))                       | 5 always, the rest fade                                                                                     | G3  |
| Pacing test             | none                                                    | three maps pass `mission-pacing.test.ts`                                                                    | G4  |
| Easter eggs             | 8 ([Easter eggs](easter-eggs.md))                       | 22, with their test                                                                                         | G6  |
| Bug bash                | none                                                    | the list below is empty                                                                                     | G7  |

### Bug bash list

Found while reading the code for this document. Each becomes a failing test, then a fix, in G7.

1. `respawn` (`2583-2595`) spawns the hero at `camX + 24` while a lock holds the camera. A wave
   mid-air can land on that point before the safe time ends, even at Intern.
2. `pause` (`1027-1033`) returns early outside a fight. A brief or a debrief cannot pause, and a
   phone call during the brief loses the page.
3. `keyStrip` (`3817-3835`) drops hints on a narrow stage, the pause hint first. On an iPhone SE
   nobody tells the player the pause key.
4. On desktop the game copies the share image to the clipboard (`labels.ts:155`). Without permission
   the copy fails silently.

## Run a playtest

Five users find about 85% of a design's usability problems, so run several small rounds rather than
one large one \[39\]. One round is 5 non-gamers and 5 gamers.

1. Give each person the page, not the game. Say nothing about a code.
2. Record the screen and the hands. On a phone, film the thumbs.
3. Stop at 15 minutes or at the end of map 1.
4. Write these numbers per person:
   - time to the game: seconds from the page to the title. The footer hint is the only help.
   - time to first kill: target under 20 s for everyone.
   - deaths per minute on map 1: target 0.5 to 1.5 at Senior. Above 2, Intern is not kind enough.
   - quit point: the phase and the camera `x` where they stopped, if they did.
   - map 1 cleared: target 7 of 10, with Assist found or not.
   - "what was your score?" at the end: the right answer is "I don't know", the HUD diet held.
   - what they say the keys were: the ki stretch taught them, or did not.
5. Change one thing per round. Measure the same numbers again.

## Check the frame budget

The target device is an iPhone SE (2nd generation): 4.7 inch, 1334 by 750 pixels \[27\]. The budget
is 16.7 ms per frame.

1. Add a histogram of `performance.now()` deltas in the loop (`canvas.game.ts:1318-1325`) behind a
   `?perf` flag, printed at the debrief.
2. Play Greenfield to the boss on the device, Safari, battery above 50%, no other tab.
3. Read the histogram: 95% of frames at or under 16.7 ms, no frame over 50 ms during the finale.
4. If it fails, profile the finale first (`arcade/domain/finale.ts`, `canvas.game.ts:3235-3272`):
   debris and shards are the most pixels per frame.

## Build the footer hint

The Konami code stays the only way in. The hint is a small arcade glyph in the site footer that
plays the code's rhythm when hovered or focused. It tells that there is a code, not what it is.
Decided in [ADR-002](decisions/ADR-002-konami-code-with-a-footer-hint.md).

| Part           | Spec                                                                                                                                    |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Component      | `packages/design/src/components/ArcadeHint.astro`, shown in the `/design/` workshop, used by the footer                                 |
| Glyph          | an inline SVG pixel joystick, 24 by 24 CSS px, in the footer's text colour, inside a 44 by 44 px hit area \[23\]                        |
| Semantics      | a `<button type="button">` with `aria-label="There is a code. You may know it."`, in the tab order                                      |
| Rhythm         | 10 pulses on hover and on focus: short short, short short, short long short long, tap tap                                               |
| Timing         | a pulse is 120 ms on and 80 ms off, a long one 240 ms. Two cycles, then still                                                           |
| Sound          | a soft click a pulse, once the visitor has touched the page (the browser's own rule for sound); none under reduced motion               |
| Press          | nothing happens. The player types the code, or swipes it on touch (`input/domain/code.ts:38-43`)                                        |
| Reduced motion | no pulse under `prefers-reduced-motion: reduce` \[41\]. The glyph stays, with its label. Motion a hover starts must be stoppable \[42\] |
| Touch          | a tap plays the rhythm once, since there is no hover                                                                                    |
| Styles         | in the component's own `<style is:global>`, no raw colours, as the design system asks                                                   |
| Test           | the workshop page renders it, and `pnpm check` holds the design rules                                                                   |

The secret stays a secret, and anyone can find it: a child who knows the code, a parent who asks.
