# Levels

Everything a level is, as data: one file per level, and `catalog/` for what levels share. Nothing
here runs; the engine reads it.

| File                | Holds                                                                           |
| ------------------- | ------------------------------------------------------------------------------- |
| `<level>.ts`        | one level: its map, events on the beat, palette, turret and boss (`MissionMap`) |
| `index.ts`          | the levels in the story's order, and how often the clock brings each            |
| `attract.ts`        | the scripted run behind a title left alone, the same on every map               |
| `catalog/foes.ts`   | every kind of foe: size, health, points                                         |
| `catalog/points.ts` | what crates, weapons, teammates, the turret and the boss are worth              |
| `catalog/lore.ts`   | one fun fact per skill, told when a crate unlocks it                            |

## Add a level

1. Copy a level file, rename it, and change its `id`, title, briefing, events and palette.
2. List it in `index.ts`, with a rarity.
3. Run `pnpm test`: `test/mission-levels.test.ts` checks every word can be drawn, the events run in
   order and end on the boss, and every foe is in the catalog. `test/mission-pacing.test.ts` holds
   the beat below: a level passes it or it does not ship.

## The beat

A level is timed on its song (`music/domain/song.ts`): one bar is 8 steps of `music.step`, 1.52 s on
Greenfield. `const { bar, half } = beatsOf(music)` from `../pacing.ts` gives the two units, and
every spawn `gap` and `delay` is written with them (`gap: half`, `delay: 2 * bar`), never as a loose
number. The cabinet starts a wave on the song's next half bar, so foes enter on the beat. A boss
phase's `rest` is in bars: 1, 0.75, then 0.5.

The curve a map draws, read by `pacingReport(map)` at a par walk, comes in four panels
([Design](../../../../docs/design.md#rhythm-and-pacing)):

| Panel | What it holds                                                                  | Reads      |
| ----- | ------------------------------------------------------------------------------ | ---------- |
| Ki    | crates, a board, one foe at a time, for eight bars or more                     | 0 to 1     |
| Shō   | the first lock: groups a bar apart, one ambush from behind                     | 2          |
| Ten   | the turret lock with its wave, the set piece                                   | 3          |
| Ketsu | a valley, the last lock, a breather of 8 to 12 s with a secret in it, the boss | 0, 2, 0, 3 |

After each lock the curve falls to 0 for at least one cycle (four bars). What fills a valley is what
costs no tension: crates, teammates, boards, colleagues, props. A thing at `x` is met when the
camera's right edge reaches `x + 198`, so the next rise's `at` sits past the last item's `x + 198`.

The six assertions every map passes (`CHECKS` in `../pacing.ts`): three peaks or more before the
boss, each followed by a valley of a cycle; no stretch above 1 longer than 45 s; a breather of 8 to
12 s before the boss with a prop, a teammate or a ledge crate in it; every gap and delay on a half
bar; every boss rest 1, 0.75 or 0.5 bars; one spawn in four from the left, never the first.

To read a map's curve while tuning it:

```sh
node -e 'import("./packages/mission/src/campaign/domain/levels/index.ts").then(async ({ MAPS }) => {
  const { pacingReport } = await import("./packages/mission/src/campaign/domain/pacing.ts");
  for (const m of MAPS) { const r = pacingReport(m); console.log(m.id, r.curve.map((s) => s.intensity).join(""), r.passes); }
})'
```
