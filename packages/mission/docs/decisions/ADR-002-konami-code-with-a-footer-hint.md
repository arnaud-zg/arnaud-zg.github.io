# ADR-002: The Konami code stays, with a footer hint

[📚 Docs](../README.md) · [🧭 Decisions](./README.md) · **ADR-002**

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

The mission starts on the Konami code, typed or swiped (`src/input/domain/code.ts`). Nothing on the
site says it exists. A publishable game wants players, and a secret nobody finds is not a secret, it
is dead code.

| Option                                | Buys                                         | Costs                                                 |
| ------------------------------------- | -------------------------------------------- | ----------------------------------------------------- |
| A visible Play button                 | everyone finds it                            | the secret is gone, and the site reads as a game site |
| Nothing                               | the secret stays                             | nobody finds it                                       |
| A discreet hint that plays the rhythm | the secret stays, anyone curious can find it | one small component in the design system              |

## Decision

The Konami code stays the only way in. The site's footer gets a small arcade glyph. It plays the
code's rhythm when hovered, focused or tapped. Its accessible label says there is a code, not what
it is. It lives in `packages/design`, the workshop shows it, it has a 44 px hit area, and it does
not move under reduced motion. The spec is in [Publish](../publish.md#build-the-footer-hint).

## Consequences

- A visitor who knows the code sees a wink. A visitor who does not can ask, or search the rhythm.
- The design system gains one component, and every site that uses the footer gets the hint.
- The playtest measures "time to the game" with the hint as the only help.
