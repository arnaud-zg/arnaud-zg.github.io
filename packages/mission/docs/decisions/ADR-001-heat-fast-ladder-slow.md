# ADR-001: Heat stays the fast loop, a ladder is the slow one

[📚 Docs](../README.md) · [🧭 Decisions](./README.md) · **ADR-001**

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

The difficulty today is one loop, `heat`, in `src/director/domain/director.ts`: a skill estimate
that fades over 30 seconds drives 11 knobs every frame. It has no notion of a par run, no ceiling
per player, and it hands out help only after two deaths in one spot. The user asked for an engine as
explicit as Mario Kart's item tables, hidden from the player, fun for gamers and non-gamers.

Three options were on the table:

| Option                                                    | Buys                                                            | Costs                                                                             |
| --------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Replace heat with a position ladder                       | one table, easy to read                                         | loses the second-to-second response and the 30 s memory. Waves would feel stepped |
| Keep heat, extend `mercyOf`                               | smallest change                                                 | still no par, still no ceiling. Help keeps depending on dying in the same place   |
| Keep heat as the fast loop, add a ladder as the slow loop | par, ceiling, explicit odds per tier, and the knobs stay smooth | two loops to reason about. Each stays small and tested                            |

## Decision

Heat keeps every knob it has and stays the fast loop. A new `difficulty.ts` holds the slow loop. It
reads a distance from par at checkpoints and maps it to four tiers: Intern, Senior, Staff,
Principal. One table per tier sets heat's floor and ceiling, the crate odds, the wave trims, the
shortest telegraph and the safe time after a respawn. The tier moves one row per checkpoint. Nothing
of it shows on screen. Assist is one switch in the pause menu that caps the tier at Senior.

Left 4 Dead is the precedent for two loops that do different jobs: its Director changes the pacing
and leaves the amplitude alone. Mario Kart is the precedent for the table: position in, odds out.

## Consequences

- The score is never adjusted, as today. An easier run meets fewer foes and scores less.
- One mistake costs one thing. A death lowers heat, never the tier, and keeps the weapon at the two
  low tiers.
- `test/mission-director.test.ts` keeps its three skill profiles, and a new test holds the ladder.
- A later record may replace the distance formula. The two-loop shape stays.
