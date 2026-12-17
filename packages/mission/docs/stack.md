# Stack plan: G2 to G7

[📚 Docs](README.md) · [Publish](publish.md) · **Stack plan**

**Six pull requests, one stack. Each names the files it touches, the tests it adds and the one line
that says it is done.** G1 is this document. Each next branch starts from the previous one.

| Figure | Counts                                                |
| ------ | ----------------------------------------------------- |
| 6      | pull requests, G2 to G7                               |
| 10     | new domain files, every one with a `node --test` file |
| 5,449  | lines in `canvas.game.ts` after G7, 5,336 before G2   |

## The rule for every PR

New logic lives in a domain, with a `node --test` file. The cabinet,
`src/arcade/adapters/canvas.game.ts`, only gets thinner where a PR touches it. A method that moves
into a domain leaves a call behind, never a copy. The check `pnpm check` holds `adapters → domain`.
Contexts look only where the README's map says. A PR that changes what visitors play adds a
changeset for `portfolio`.

## The pull requests

| PR  | Branch                        | New in `src/`                                                                                                                                                         | Test                                                                |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| G2  | `feat/mission-difficulty`     | `director/domain/difficulty.ts`                                                                                                                                       | `mission-difficulty.test.ts`                                        |
| G3  | `feat/mission-hud-diet`       | `arcade/domain/hud.ts`                                                                                                                                                | `mission-hud.test.ts`                                               |
| G4  | `feat/mission-pacing`         | `campaign/domain/pacing.ts`                                                                                                                                           | `mission-pacing.test.ts`                                            |
| G5  | `feat/mission-everyone-plays` | `arcade/domain/settings.ts`, `arcade/domain/hints.ts`, `arcade/adapters/storage.settings.ts`                                                                          | `mission-settings.test.ts`                                          |
| G6  | `feat/mission-easter-eggs`    | `campaign/domain/levels/catalog/eggs.ts`, `arcade/adapters/canvas.eggs.ts`                                                                                            | `mission-eggs.test.ts`                                              |
| G7  | `feat/mission-publishable`    | `arcade/domain/save.ts`, `perf.ts` and `phases.ts`, `campaign/domain/levels/attract.ts`, `arcade/adapters/storage.save.ts`, `canvas.attract.ts` and `console.perf.ts` | `mission-save.test.ts`, `mission-attract.test.ts`, one test per bug |

### G2: the difficulty ladder

- **Touches.** In `director.ts`, `heatToward` takes the tier's floor and ceiling. In
  `canvas.game.ts`: `adjust` (1407), `spawnHero` (2597), `supplyDrop` (2617), the crate fill, the
  Assist line of the pause menu. `mission-director.test.ts` grows.
- **Done when.** A player 35% behind par meets Senior odds at the next crate. A Principal never
  draws a life. Every column is monotonic. Assist toggles in pause and leaves no mark.

### G3: the HUD diet

- **Touches.** `hud.ts` decides what shows and for how long, from the game's changes. In
  `canvas.game.ts`: `hudLines` and `hud` (4750-4833), `keyStrip` (3817), `drawTitle` (4399). The
  energy glow moves to the hero's outline.
- **Done when.** Two seconds after the last change, only lives, arms and bombs are drawn. The title
  shows 5 pieces at most. The stage keeps 95% of its height on an iPhone SE.

### G4: pacing

- **Touches.** The three level files, re-timed on half bars. `levels/README.md` gets the rule.
- **Done when.** All three maps pass the six pacing assertions
  ([Design](design.md#the-pacing-test-for-g4)).

### G5: everyone plays

- **Touches.** In `input/domain/controls.ts`: a remap table and a one-thumb mode. `settings.ts`
  holds the model; its zod schema sits in `storage.settings.ts`, since `pnpm check` lets only an
  adapter import a library. In `canvas.game.ts`: `drawPaused` becomes a menu, drawn by
  `canvas.menu.ts`. The still phase (529, 3702) becomes motion off. `briefing` loses the card. The
  ki hints arrive, in `arcade/domain/hints.ts`. `mission-controls.test.ts` arrives, with
  `mission-onboarding.test.ts`.
- **Done when.** Reduced motion plays the game with shake, weather and the white frame off. Every
  key remaps. The ki stretch, up to the first lock, shows each key once: G4 moved that lock from 400
  to 680 units, and the first 400 now hold move and fire. Haptics have their own switch.

### G6: easter eggs

- **Touches.** In `combat/domain/bosses.ts`: the sudo window. In `canvas.game.ts`: the triggers,
  each a call; the payoffs play in `arcade/adapters/canvas.eggs.ts`, a new adapter, and the HUD
  model gets one line for an egg's words.
- **Done when.** 22 eggs fire from their triggers. None punishes. Every string passes the
  banned-text list.

### G7: publishable

- **Touches.** `save.ts` holds the model; its zod schema sits in `storage.save.ts`, as the settings'
  does. `attract.ts` is the scripted run as a function of the clock, drawn by `canvas.attract.ts`.
  `perf.ts` is the `?perf` histogram, sampled in `frame` and printed by `console.perf.ts`. The four
  bug-bash fixes, each with its test. To make room in `canvas.game.ts`, the scenery and the arm move
  to `canvas.draw.ts`, the buttons' faces to `dom.buttons.ts`, the loadout's lines to `layout.ts`.
- **Done when.** Every row of the checklist in [Publish](publish.md) is closed but one: the frame
  budget on an iPhone SE. The PR records a desktop stand-in for it. **The measurement on the device
  is outstanding**, and G7 is not finished until the owner
  [makes it](publish.md#check-the-frame-budget).

## Order and dependencies

```mermaid
flowchart LR
  g1["G1: this document"] --> g2["NEW: G2 difficulty"] --> g3["G3 HUD diet"] --> g4["G4 pacing"] --> g5["G5 everyone plays"] --> g6["G6 eggs"] --> g7["G7 publishable"]
```

G3 needs G2's tier for the Assist line in pause. G5 needs G3's pause menu. G6 needs G2's tiers for
the sudo crate and the shield. G7 closes the checklist, all but the device measurement. The order is
also the order of value to a visitor. First a game that fits them and a screen they can read. Then a
rhythm they feel, a game they can reach, the smiles, the polish.
