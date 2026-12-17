# 📚 Mission docs

[`@arnaud-zg/mission`](../README.md) · **📚 Docs**

**The design bible of the secret arcade mission: what makes it fun, how hard it gets, how anyone
reaches the end.** Gamer or not. Every rule names a source you can open. Every page says what the
code does today, with file and line, and what the next pull requests, G2 to G7, change.

| Figure | Counts                                                               |
| ------ | -------------------------------------------------------------------- |
| 42     | sources, each opened and checked on 2026-12-16                       |
| 4      | difficulty tiers: Intern, Senior, Staff, Principal, never shown      |
| 11     | HUD elements in a fight, 3 stay in view, the rest shows what changed |
| 6      | pull requests to a publishable game, G2 to G7, one stack             |

| If you want to…                                            | Read                                  |
| ---------------------------------------------------------- | ------------------------------------- |
| know why people play, and the rhythm a map must keep       | 💡 [Design](design.md)                |
| see the difficulty engine, explicit like a kart race       | 💡 [Difficulty](difficulty.md)        |
| know what stays on screen, and how the game teaches itself | 💡 [Screen and onboarding](screen.md) |
| look an easter egg up: trigger, payoff, where it fits      | 📖 [Easter eggs](easter-eggs.md)      |
| ship it: the checklist, the playtest, the footer hint      | 🛠️ [Publish](publish.md)              |
| see what each pull request G2 to G7 touches and proves     | 📖 [Stack plan](stack.md)             |
| open a source                                              | 📖 [Sources](sources.md)              |
| know why not the obvious way                               | 🧭 [Decisions](decisions/README.md)   |

The game's rules live in `src/*/domain`, pure and tested with `node --test`. The cabinet that plays
them is `src/arcade/adapters/canvas.game.ts`. Line numbers in these pages point at
[commit `b7f0f3a`](https://github.com/arnaud-zg/arnaud-zg.github.io/commit/b7f0f3a), the tip of
`main` on 2026-12-16.
