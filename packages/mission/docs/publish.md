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

Each line says where the game stands, and what holds it: a file in `src/` or a test in `test/`. One
row is open, and only a device can close it.

| Item                    | Done when                                                                                                     | State | Held by                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Attract screen          | after 20 s idle, a 15 s scripted run plays behind the title, then the title returns. With motion off it waits | done  | `campaign/domain/levels/attract.ts`, `mission-attract.test.ts`                                                                          |
| Pause and settings      | pause holds sound, vibration, Assist, motion, auto-fire, one thumb, keys. `P` and the pause button open it    | done  | `arcade/domain/settings.ts`, `mission-settings.test.ts`                                                                                 |
| Progress saved          | the best score per map and the maps cleared survive a reload. The debrief says when a run beats the best      | done  | `localStorage` key `mission`, `arcade/domain/save.ts`, `mission-save.test.ts`. The settings keep a key of their own, `mission-settings` |
| End screen share        | an image and a message, and the card says the map and the rank                                                | done  | `arcade/adapters/web.share.ts`, `mission-share.test.ts`                                                                                 |
| Reduced motion          | the game, with motion off                                                                                     | done  | `effectsOf` in `arcade/domain/settings.ts`, `mission-settings.test.ts`                                                                  |
| 60 fps on an iPhone SE  | 95% of frames on time over a 3-minute run, measured [on the device](#check-the-frame-budget)                  | open  | no device has run it. `?perf` is in, and a desktop stand-in [gives its numbers](#the-desktop-stand-in)                                  |
| Difficulty for everyone | the ladder and Assist ([Difficulty](difficulty.md))                                                           | done  | `director/domain/difficulty.ts`, `mission-difficulty.test.ts`                                                                           |
| HUD diet                | 3 always, the rest fade ([Screen](screen.md))                                                                 | done  | `arcade/domain/hud.ts`, `mission-hud.test.ts`                                                                                           |
| Pacing test             | three maps pass the six assertions                                                                            | done  | `mission-pacing.test.ts`                                                                                                                |
| Easter eggs             | 22, with their test ([Easter eggs](easter-eggs.md))                                                           | done  | `campaign/domain/levels/catalog/eggs.ts`, `mission-eggs.test.ts`                                                                        |
| Bug bash                | the four bugs below each have a test and a fix                                                                | done  | the table below                                                                                                                         |

### Bug bash

Four bugs, found while reading the code for this document. Each got a failing test, then a fix.

| Bug                                                                                                  | Now                                                                                                                                                                             | Test                     |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| the hero came back at the left of a locked stage, where a wave could land before the safe time ended | the hero comes back on the first spot no bug or drone can get to within the safe time, or on the clearest one (`landingOf`, `moves/domain/ground.ts`)                           | `mission-ground.test.ts` |
| nothing outside a fight could pause                                                                  | `P` and the button pause the brief, the continue countdown and the debrief. A call or a tab left pauses them too, but not the debrief, which waits (`arcade/domain/phases.ts`)  | `mission-pause.test.ts`  |
| a narrow stage dropped the pause key from the strip of keycaps                                       | the keys the first stretch teaches go first, the pause key never goes (`stripFor`, `arcade/domain/hud.ts`)                                                                      | `mission-hud.test.ts`    |
| a score image the browser refused to copy failed without a word                                      | the toast says the image was refused and the post holds the words alone. A toast waits for a player whose post opened over the game (`toastOf`, `arcade/adapters/web.share.ts`) | `mission-share.test.ts`  |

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

The target device is an iPhone SE (2nd generation): 4.7 inch, 1334 by 750 pixels \[27\]. Its screen
draws 60 frames a second, so the budget is 16.7 ms per frame. **No one has measured it on the device
yet: that step is the owner's.**

1. Open the site on the device with `?perf` at the end of the address, in Safari, battery above 50%,
   low power mode off, no other tab. Low power mode halves the frame rate.
2. Enter the code and play Greenfield to the boss. The clock picks the first map: 13:37 and 04:04
   always bring Greenfield.
3. Read the verdict at the debrief. It shows on the stage for a few seconds:
   `95.0% OF 10800 FRAMES ON TIME · P95 16.7 MS · WORST 33.4 MS`. The finale, the time the game
   takes in each frame and the buckets are in the console, which Safari on a Mac opens for a
   plugged-in phone.
4. The row closes at 95% or more on time, with no frame over 50 ms during the finale. Write the
   numbers in the table above.
5. If it fails, profile the finale first (`arcade/domain/finale.ts`, `drawVortex` in
   `canvas.game.ts`): debris and shards are the most pixels per frame.

A frame counts as on time up to 17.7 ms, since Safari's clock ticks in whole milliseconds and reads
16.67 as 17 (`BUDGET`, `arcade/domain/perf.ts`). Only fights count, never a pause.

### The desktop stand-in

A bot played Greenfield to the boss's fall on 2026-12-17, in headless Chrome on a Mac, with the CPU
slowed 4 times, at the iPhone SE's 375 by 667 points and scale 2. **These numbers are not the
device's and do not close the row**: they say the game's own code leaves room in a frame, and
nothing about Safari, the phone's graphics chip or its heat.

| Figure                          | Desktop stand-in | Target            |
| ------------------------------- | ---------------- | ----------------- |
| frames on time, of 10,314       | 100%             | 95%               |
| 95 frames in 100 under          | 16.7 ms          | 16.7 ms           |
| worst frame of the finale, 278  | 16.8 ms          | 50 ms             |
| game code in a frame, 95 in 100 | 2.2 ms           | none, for reading |
| game code in a frame, the worst | 12.4 ms          | none, for reading |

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
| Cursor         | the normal one, and no hover look but the rhythm: nothing promises a click                                                              |
| Place          | one line under the profile links, with the privacy link and the bird                                                                    |
| Press          | nothing happens. The player types the code, or swipes it on touch (`input/domain/code.ts:38-43`)                                        |
| Reduced motion | no pulse under `prefers-reduced-motion: reduce` \[41\]. The glyph stays, with its label. Motion a hover starts must be stoppable \[42\] |
| Touch          | a tap plays the rhythm once, since there is no hover                                                                                    |
| Styles         | in the component's own `<style is:global>`, no raw colours, as the design system asks                                                   |
| Test           | the workshop page renders it, and `pnpm check` holds the design rules                                                                   |

The secret stays a secret, and anyone can find it: a child who knows the code, a parent who asks.
