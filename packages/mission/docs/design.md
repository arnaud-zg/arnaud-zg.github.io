# Design: why people play, and the rhythm a map keeps

[📚 Docs](README.md) · **Design** · [Difficulty](difficulty.md) · [Screen](screen.md) ·
[Sources](sources.md)

**A good game sits a step past the player's skill, makes every failure theirs, and feels good from
the first second.** Eight sources, eight rules. This page turns each source into a rule the mission
follows. The second half applies the rules to time: the tension curve of a map, the waves on the
beat, and a test that holds both. Numbers in brackets point to the [Sources](sources.md).

| Figure     | Counts                                                                 |
| ---------- | ---------------------------------------------------------------------- |
| 8          | sources on fun, each turned into one rule below                        |
| 3 to 5 s   | how long Left 4 Dead sustains a peak before it lets the player breathe |
| 30 to 45 s | how long it then relaxes before building again                         |
| 1.52 s     | one bar of the Greenfield song: the unit that times every wave         |

## What the research says, and what we do with it

| Source                          | What it says                                                                                                                                            | What the mission does                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flow \[1\] \[2\]                | Challenge above ability brings anxiety, below it boredom \[1\] \[2\]. Chen wants difficulty that adapts to each player, not to system rules \[1\].      | Difficulty follows the player and never asks. Today it is the heat in `director.ts`. Next it is the ladder in [Difficulty](difficulty.md).                                   |
| Self-determination \[3\]        | In four studies, in-game competence and autonomy predicted enjoyment, preference and well-being after play \[3\]. Intuitive controls raised both \[3\]. | Competence: the chain and the rank. Autonomy: six secret moves nobody is told (`moves/domain/combos.ts:16-23`), three weapons a map, the Assist switch.                      |
| Theory of Fun \[4\] \[5\] \[6\] | Fun is learning: spotting patterns and pushing at the limit of what you can do \[6\]. Dopamine is the teaching signal \[5\].                            | Every foe telegraphs one pattern. Every boss falls to one engineering idea the player has to learn (`combat/domain/bosses.ts`).                                              |
| MDA \[7\]                       | Mechanics make dynamics, and dynamics make aesthetics \[7\]. The designer works from the rules, the player feels the result \[7\].                      | Rules live in `src/*/domain`, feelings in the cabinet. The pacing test below reads the mechanics and asserts the dynamics.                                                   |
| Four keys \[8\]                 | Hard Fun is fiero, the triumph. Easy Fun is curiosity. Altered States is how play changes your mood. The People Factor is the crowd \[8\].              | Hard Fun: the bosses. Easy Fun: the secrets and [eggs](easter-eggs.md). Altered States: the song that grows with the fight (`music/domain/song.ts`). People: the share card. |
| Fear of failing \[9\]           | Players who blamed themselves for a loss liked the game more than those who blamed the game \[9\]. Failing some, then winning, rated best \[9\].        | Every death must be readable: a telegraph seen, a shot that a guard could stop. No shot from off screen without its alert.                                                   |
| Game feel \[10\]                | Feel is real-time control, a simulated space with consequences, and polish \[10\]. Swink prototypes it from day one \[10\].                             | Coyote time, the jump buffer, hit-stop and the magnet in `moves/domain/motion.ts`, all tested.                                                                               |
| Juice \[11\]                    | Small reactions to every action turn a dull game into a satisfying one: particles, shake, sound \[11\].                                                 | Keep every effect, give each a switch: shake and flashes go off under Assist and under reduced motion ([Screen](screen.md)).                                                 |

Eight rules come out of the table, and every page here applies them:

1. Challenge sits a little above ability, and moves with it.
2. Every failure names its cause.
3. One new pattern at a time, learned by doing.
4. The player always has a choice: a weapon, a move, a secret.
5. Feel first: control, space, polish. Every effect has a switch.
6. Show what changed. Hide the rest.
7. Tension comes in peaks and valleys, on the beat.
8. Never punish twice. One mistake costs one thing.

## Rhythm and pacing

### Peaks and valleys, never a plateau

Valve's AI Director for Left 4 Dead starts from an observation: "Constant, unchanging combat is
fatiguing. Long periods of inactivity are boring. Unpredictable peaks and valleys of intensity
create a powerfully compelling and replayable experience" \[13\]. Its loop has four states. Build Up
fills the world with threats until the players' intensity peaks. Sustain Peak holds it 3 to 5
seconds. Peak Fade lets the fight play out. Relax keeps threats minimal for 30 to 45 seconds, then
Build Up starts again \[13\]. Booth is explicit that "the algorithm adjusts pacing, not difficulty":
the frequency changes, the amplitude does not \[13\].

Half-Life 2's commentary says the same from the level designer's chair. A quiet puzzle after a fight
is there because "pacing contrasts like this can accentuate the high moments by resetting the
player's emotional state" \[28\]. A playtest of the canals "identified insufficient tension and a
somewhat monotonous experience" and the section was rebuilt \[28\]. Marc Laidlaw on holding the
crowbar back: "We're pacing it, holding back for the payoff" \[29\].

Doom (2016) adds the direction of the push. Push-forward combat drops regenerating health, reloading
and cover, and the player takes what they need from the enemies \[30\]. The mission already pays for
aggression: energy per kill (`moves/domain/combos.ts:26`) and a chain that dies after 1.6 seconds of
quiet (`combat/domain/score.ts:3`).

### Four panels per map

Koichi Hayashida likens a Mario level to kishōtenketsu, the four-panel comic \[31\]. The comic
introduces a concept, develops it, twists it, then concludes \[31\]. A level teaches a mechanic,
then tests it in a harder setting. It twists it so the player uses it in a new way, then lets them
show mastery \[31\] \[32\]. The mission's maps take the same four beats.

```mermaid
flowchart LR
  ki["Ki: the intro stretch<br/>one crate, one foe, one key"] --> sho["Shō: locks 1 and 2<br/>waves, the first ambush"]
  sho --> ten["Ten: the set piece<br/>turret, incident or colleague"]
  ten --> ketsu["Ketsu: the boss<br/>every pattern, with rests"]
```

### What Metal Slug and Metamoqester teach

Metal Slug (Nazca, published by SNK, Neo Geo arcade, 1996) keeps its screens "routinely filled with
enemy soldiers" \[33\]. Rescued hostages hand out weapons. One hit kills, and a death takes the
weapon away \[33\]. We keep the readable sprites, the hostages as teammates, and the one hit. We
drop the weapon loss at the low tiers: it is a second punishment for one mistake
([Difficulty](difficulty.md)).

Metamoqester (Banpresto, arcade, Japan, November 1995, as _Oni: The Ninja Master_) is a boss-rush
fighting game \[34\]. One or two players pick a ninja, a monk or a priestess. The three turn into
demons and fight giant monsters across the globe \[34\]. Its monsters hit hard and refill their
health each round, and its screen shake is disorienting \[34\]. We keep what makes it work. A boss
is the whole point of a map, and its hitboxes are big and honest. The hero has a second form too,
the full-energy aura (`arcade/domain/finale.ts:44-47`). We reject the health refill and the shake
nobody can turn off.

### Today's curve on Operation: Greenfield

Read from `campaign/domain/levels/greenfield.ts:92-148`, at par pace (1900 units in 180 seconds,
`greenfield.ts:16-17`). Intensity uses the song's own scale, `music/domain/song.ts:30-32`: 0
exploring, 1 foes in sight, 2 a streak, 3 the boss.

| Beat        | Units        | Events (lines)                                                                  | Today                       | Target                                  |
| ----------- | ------------ | ------------------------------------------------------------------------------- | --------------------------- | --------------------------------------- |
| Ki          | 0 to 310     | crate 93, drone 94, exercise 95, crate 96, 3 bugs 97, coffee 98                 | 0 to 1                      | 1: one key per moment                   |
| Shō, lock 1 | 400          | 3 waves 99-109                                                                  | 2                           | 2                                       |
| Valley      | 500 to 640   | crate 110, mate 111, robots 112-113                                             | 0 to 1                      | 0 for one cycle, the mate as the secret |
| Ten, lock 2 | 760 to 880   | crate, exercise, duck 114-116, turret lock 117-123                              | 2                           | 3: the set piece                        |
| Valley      | 1060 to 1120 | bugs and the nitpicker 124-125, mate 126                                        | 1                           | 0 to 1                                  |
| Lock 3      | 1200         | 4 waves and the PM 127-139                                                      | 2                           | 2                                       |
| Tail        | 1280 to 1600 | crates 140-141, keyboard 142, mate 143, robots and drones 144-145, exercise 146 | 1, flat, for 320 units      | one valley, one last build              |
| Breather    | 1600 to 1900 | nothing                                                                         | 0 for 300 units, about 28 s | 8 to 12 s, with a secret                |
| Ketsu       | 1900         | boss 147, rests 1.6, 1.2, 0.8 s (lines 74-76)                                   | 3                           | 3, rests on the bar                     |

Three findings. The tail is a plateau at 1 for 320 units: Valve's canals. The breather before the
boss is the longest silence of the map and holds nothing. The spawn gaps, 0.5 to 3.5 seconds, have
no relation to the song.

G4 re-timed the three maps on this reading. Greenfield opens calm for 13 bars, peaks at its first
lock, falls to 0 for 19 s, rises to the turret as its set piece, falls again, peaks at the last lock
with the PM, and breathes 11 s with a captive teammate and a keyboard before the roots. Ship It grew
to 2,100 units and Deep Dive to 2,200, so each valley lasts a cycle at walking pace with its crates
and boards in it.

### The rule set

- **Peaks.** A map has 3 peaks or more before the boss. A peak is a lock or a set piece.
- **Valleys.** After each peak, intensity falls to 0 for at least one song cycle, 6 to 7 seconds. It
  stays there for 45 seconds at most, Valve's relax \[13\], and a valley is never empty: crates,
  boards, teammates and colleagues fill it.
- **No plateau.** Never more than 45 seconds at intensity 2 or above without a valley. Valve's relax
  of 30 to 45 seconds is the model \[13\].
- **The breather.** The last stretch before the boss lasts 8 to 12 seconds at par. It holds a
  secret: a prop, a teammate or a hidden crate ([Easter eggs](easter-eggs.md)).
- **On the beat.** A bar is 8 steps (`song.ts:19`) of the map's `music.step`: 1.52 s on Greenfield,
  1.60 s on Ship It, 1.68 s on Deep Dive. Every spawn `gap` and `delay` is a multiple of half a bar,
  written as `half` and `bar` from `beatsOf(music)`. A wave starts on the song's next half bar: a
  cycle is 6 s, and waiting for the C chord would hold a wave that long. Boss rests are 1, 3/4 and
  1/2 bar by phase; live, the heat's scale lands on a beat, a quarter bar, never under half a bar.
- **From behind.** Valve sends 75% of mobs from behind a team of four \[13\]. One hero cannot cover
  two sides, so one spawn in four comes from the left, never the first of a map. Greenfield had two
  before G4; it has three of twelve now, one per lock.
- **Hands, not eyes.** Every peak asks for a move the ki stretch taught. A new move appears only in
  the ten beat, with its telegraph.

### The pacing test, for G4

A pure function, `curveOf(map)` in `campaign/domain/pacing.ts`, walks the events at a par walk: 56
units a second over a free stretch, a named stop for each crate, teammate, prop, board and
colleague, and the time a lock holds the camera, from its wave counts and gaps. G4 chose the walk
over the map's `length / par`: that pace spreads the fights over the whole map, and reads a 300-unit
stretch as 28 s where a player walks it in 6. It returns `{ seconds, at, intensity }[]`, one sample
a half bar, and `pacingReport(map)` turns it into the six checks below.
`test/mission-pacing.test.ts` then holds, for each of the three maps:

1. At least 3 peaks before the boss, each followed by a valley of one cycle or more.
2. No stretch above intensity 1 longer than 45 seconds.
3. A breather of 8 to 12 seconds before the boss, with a secret event in it.
4. Every `gap` and `delay` within 0.02 s of a multiple of half a bar.
5. Every boss phase `rest` equal to 1, 0.75 or 0.5 bars.
6. One spawn in four from the left, and never the first spawn of the map.

The levels README (`campaign/domain/levels/README.md`) gets a line: a new level passes the pacing
test or it does not ship.

## Rules we dropped, and why

- **Show the difficulty tier on screen.** Dropped. Resident Evil 4 hid its adjustment so well that
  fans pieced it together from footage, and Capcom never confirmed it \[14\]. A visible tier gets
  played instead of the game.
- **Rubber-band the score.** Dropped, as `director.ts:5-6` already says. An easier run meets fewer
  foes and scores less on its own.
- **Random waves.** Dropped. Valve uses structured unpredictability, population functions with a
  designer-set amount of randomness \[13\]. We author and time our maps, and the ladder adds the
  only randomness: what a crate holds.
