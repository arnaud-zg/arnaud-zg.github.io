# ADR-003: The HUD shows only what changed

[📚 Docs](../README.md) · [🧭 Decisions](./README.md) · **ADR-003**

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

The fight draws 11 elements at once (`canvas.game.ts:4777-4833`, `3817-3835`). They are score, arms,
ammo, bombs, lives, skills, debt, chain, hits, an energy bar and a strip of eight keycaps. On an
iPhone SE the dark box takes 19% of the stage. The user asked not to show too much on screen.

| Option                                 | Buys                        | Costs                                                        |
| -------------------------------------- | --------------------------- | ------------------------------------------------------------ |
| Keep the arcade HUD                    | tradition, a score to chase | a fifth of a small screen, numbers nobody reads in a fight   |
| A toggle, full or minimal              | each player picks           | two HUDs to maintain, and the default still decides          |
| Show only what changed, fade after 2 s | one HUD, a clear stage      | the score leaves the fight. It comes back at every chain end |

## Decision

Three things stay on screen: lives, the weapon with its ammo, bombs. Everything else appears when
its value changes and fades two seconds later. The energy bar becomes a glow on the hero's outline.
The key strip shows while learning and after a pause, then goes. The score shows its total when a
chain ends, and in full at the review. The rule and the verdict per element are in
[Screen](../screen.md#todays-hud-element-by-element).

## Consequences

- `arcade/domain/hud.ts` decides what shows, from the game's changes, and is tested. The cabinet
  draws what it is told.
- A player cannot read their score mid-fight. The playtest checks that nobody misses it.
- Every later element follows the rule or argues for a new record.
