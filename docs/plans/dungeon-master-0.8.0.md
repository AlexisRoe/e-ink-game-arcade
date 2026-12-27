# Implementation plan: Dungeon Master 0.8.0

Date: 2026-12-27 · Status: approved

One release from the integration branch `AlexisRoe/Dungeon-Master-improvements`, so that open rounds are dropped only once. All numbers marked "start value" are guesses that package 8 tunes by simulation.

## 1. Decisions

| Topic | Decision |
|---|---|
| Late waves | Only the last wave gets harder. Waves 8 to 11 keep their strength |
| Wizards | Every further wizard costs more; the fourth is already expensive |
| Rooms | Prices stay; the round starts with more gold |
| Gate | Cannot be closed during a wave on Hard; free on Easy and Normal |
| Length | 8 waves, 12 waves, endless |
| Map shapes | Corridor (today), fork, cavern |
| Masters | Classic (today), Necromancer, Warlord |
| Buildings | Ballista, flame vent, trapdoor, door, bomber, workshop, prison, altar |
| Heroes | Paladin; golem or king leads the last wave |
| Pathways | Treasure finds |
| Scenarios | Yes, hand-made |
| Open rounds | Dropped once; the history is kept |

Not built: ring, Miser, relics, limited arsenal, boulder, burning tar, enchanter, troll, sapper, trapper, lever gate, two entrances.

### Changes after the first balance run
The numbers in section 2 are start values; the current ones are in the constants and in ADR 0015. Decided after it:

| Topic | Decision |
|---|---|
| Late waves | Waves 8 to 11 get steeper on Hard only. Easy and Normal stay calm there. No fourth level |
| Workshop | 1 more damage per trap in total, not per level; cheaper again |
| Prison | Ransom and trade only between waves; 3 gold per prisoner again |
| Archer | Is built after all: shoots minions up to 2 tiles away, also beside the way |
| Powers of the master | Lightning and what sets a master apart have pictures in the panel and the guide |

## 2. Rules

### Economy and gate
- **Wizard price:** 10, 12, 16, 24, then 12 more for each further one (start values). It depends on the wizards that stand or lie in the dungeon now. Improving costs 10 as before, and the refund is always based on 10, so removing and rebuilding never pays.
- **Starting gold:** 30 instead of 22 (start value).
- **Hard gate:** `close` is illegal while `isWave`. Between waves it works as today. The button is disabled and says why. "Change the plan" must still reach a closed gate.

### Masters
| Master | Power | Drawback |
|---|---|---|
| Classic | none | none |
| Necromancer | Necromancer costs 8 instead of 12, crypt 6 instead of 9 | No lightning per wave |
| Warlord | Minions have 30 % more health | Everything in `TRAPS` costs 25 % more, rounded up |

Assumption: an altar still gives lightning to the Necromancer. It is the master's only source of it.

### Waves and heroes
- **Finale:** the boss and its escort together have about 190 base health in a round of 12 waves, always more than the strongest possible wave before it. The seed picks golem or king, and the preview names the boss.
- **8 waves:** the same kinds of waves with steeper growth. The boss comes in wave 8.
- **Endless:** a boss in every 12th wave, and faster growth after wave 12, so that every round ends. The score is the number of waves beaten. A lost wave cannot be tried again. The round also ends before the storage limit of 20,000 actions; count all actions, not only steps.
- **Paladin:** health 12, damage 2, speed 1, gold 3, goal throne. It ignores gold chests and cannot be frozen; ice becomes fire, as for a thawed hero. It sometimes replaces the knights of a mixed wave. The dots also show its way when a gold chest is in play.
- **Golem:** health 40, damage 4. Every hit does 2 less damage, at least 0. The master's own strikes are exempt.
- **King:** health 40, damage 3. While another hero is within 1 tile, the one with the lowest id takes his damage.
- Bosses cannot be captured or dropped by a trapdoor.

### Buildings
| Building | Where | Gold | Rule (start values) |
|---|---|---|---|
| Ballista | rock | 9 | Looks along its row and column until rock. Every second step it shoots in the direction of the most urgent hero and hits everybody in that line, 2 per level. Buildings do not stop it |
| Flame vent | rock | 8 | Sets all heroes within 1 tile on fire for 3 steps, 1 damage per level, then rests 6 steps |
| Trapdoor | floor | 8 | Sends a hero that steps on it to the entrance, then rests 12, 9 or 6 steps. Not with a chest, and every hero falls only once per wave |
| Door | floor | 4 | 30 health per level, does no damage. Heroes must break it; then it is gone. Damage stays after a wave |
| Bomber | floor | 5 | Minion with 4 health per level and no attack. When it falls, all heroes within 1 tile take 8 per level. A crypt revives it |
| Workshop | rock | 8 | Spikes, crossbows, ballistas and flame vents within 2 tiles do 1 more damage per level. Several do not add up, like arenas |
| Prison | rock | 8 | Holds up to 2 heroes that fall within 2 tiles. They bring their gold but leave no remains. Buttons: ransom all for 3 gold each, or trade 2 for 1 life (never above 10) |
| Altar | rock | 8 | During a wave, a living minion within 2 tiles with at least half its health can be sacrificed for 1 lightning per level. Then it rests 10 steps. The button is in the details of the minion. A sacrificed bomber does not explode |

### Maps
- **Fork:** one entrance and two branches that join at the far side. One is shorter to the treasure, the other to the throne, so both are used until the player fills one.
- **Cavern:** a wide open space between two short corridors.
- **Finds:** 3 marked rock tiles per mountain, at least 3 tiles from the floor, their kind visible from the start: a level II spike trap on the dug tile, a scroll (1 more lightning per wave), or a voucher (the next building costs nothing). The Necromancer gets a voucher instead of a scroll.
- Entrance, treasure and throne stay single tiles, and `isOpen` stays valid.

### Scenarios
Eight hand-made dungeons in rising difficulty, each with its own mountain, waves, starting gold, master, allowed buildings and goal ("Survive", "Lose no chest", ...). Together they introduce the new buildings. Chosen from a dropdown in the settings; the other rule settings are disabled while a scenario is chosen. Progress marks are left out of this version.

## 3. Architecture

Nearly every idea touches the same few files. Package 1 therefore registers everything first and adds hooks that do nothing yet. After that every package works in its own files.

- **Puzzle:** new required fields `rules` (a version number), `length`, `shape`, `master`, `finds`, `scenario` (id or null). `isPuzzle` rejects any other version, which drops old rounds. Rules only see the puzzle, never the options.
- **State:** `waves` is replaced by `waveOf(puzzle, index)`, because endless rounds have no last wave. New: `finds` left, `extraBolts`, `hasVoucher`, `acts` (all actions). `Hero` gets `hasFallen`; `Built` gets `held` for the prison.
- **Actions:** `ransom`, `trade`, `sacrifice`, each with a `cell`.
- **Prices and health:** `priceOf(state, kind)`, `refundOf(state, item)` and `fullHealth(item, master)` replace every direct use of `COSTS` and the old signatures, also in the simple plan and the panel.
- **Effects:** `effectOf` becomes a table with one function per building, so each family describes its own.
- **Chance:** only `drawAt` with seed, clock and cell (ADR 0012).

| New file in `src/games/dungeon-master/` | Hook, called from | Package |
|---|---|---|
| `dungeon-economy.utils.ts` | `priceOf`, `refundOf`, `canClose`; from `dungeon.utils.ts` | 2 |
| `dungeon-masters.constants.ts` | numbers of the masters | 2 |
| `dungeon-bosses.utils.ts` | `damagePerHero(state, targets, damage)`; from `hurt` | 3 |
| `dungeon-walls.utils.ts` | `fireWalls(state)`; from `defend` | 4 |
| `dungeon-floor.utils.ts` | `onEnter(state, heroId)` and `onBroken(state, cell)`; from `advance` | 4 |
| `dungeon-support.utils.ts` | `workshopBonus` from `damageOf`; `capture` from `hurt`; `ransom`, `trade`, `sacrifice` from `apply` | 5 |
| `dungeon-shapes.utils.ts` | `fork`, `cavern`; from `create` | 6 |
| `dungeon-finds.utils.ts` | `placeFinds` from `create`; `unearth` from `work` | 6 |
| `dungeon-scenarios.constants.ts` | scenario table; from `create` and `start` | 9 |

`hurt` and `damageOf` move from `dungeon-raid.utils.ts` to `dungeon-damage.utils.ts`, so that the hooks can use them without circular imports.

## 4. Work packages

```
1 Foundation ──┬─ 2 Economy, masters, gate ─┐
               ├─ 3 Waves and heroes        │
               ├─ 4 Traps and bomber        ├─ 8 Balance ── 9 Scenarios ── 10 Release
               ├─ 5 Support rooms           │
               ├─ 6 Maps and finds          │
               └─ 7 Panel, pictures, guide ─┤
0 Arcade: history and settings ─────────────┘
```

Packages 0 and 1 start together. Packages 2 to 7 run in parallel once 1 is merged. 8, 9 and 10 follow one after the other.

### 0. Arcade: history, retry, settings
- **Files:** `src/arcade/game.types.ts`, `src/arcade/options.utils.ts`, `src/stores/`, `src/features/dialogs/`, `src/features/game/`.
- **Endless rounds:** optional `isEndless(options)` in the contract. New history entries store an optional `isEndless`; old ones stay valid. Endless rounds count for the best score although they are lost, and not for the win rate or the streak.
- **Statistics per setting:** once a game is chosen in the history, a second `Dropdown` filters by its recorded settings.
- **Retry:** optional `canRetry(options)`; without it nothing changes. It hides "Change the plan".
- **Settings:** an `OptionField` can be shown as a `Dropdown`, and can disable the other fields while it is not at its initial choice. `optionsText` then only names this one.
- **Done when:** every other game behaves as before, and old history entries load. ADR 0014.

### 1. Foundation (blocks 2 to 7)
- Everything in section 3, with today's behaviour: new kinds are registered with names, hints, numbers and simple placeholder pictures, and the hooks do nothing.
- New buildings stay out of the palette until their package is merged.
- The four options (difficulty, length, master, dungeon) are defined, but only offer what works.
- A repeatable simulation, `npm run balance`: rounds won, losses per wave and wins per plan, for chosen level, length, shape and master. It is not part of `npm test`.
- **Done when:** existing tests pass with changes only for new fields and signatures, and the simulation gives about the numbers of ADR 0012. ADR 0017 (0013 is taken by Tally).

### 2. Economy, masters, gate
- **Files:** `dungeon-economy.utils.ts`, `dungeon-masters.constants.ts`.
- **Tests:** price of the first to fifth wizard; removing and rebuilding never gains gold under any master; Hard gate in and between waves; retry on Hard ends with a closed gate; no lightning for the Necromancer.

### 3. Waves and heroes
- **Files:** `dungeon-waves.utils.ts`, `dungeon-bosses.utils.ts`, the hero parts of `dungeon-raid.utils.ts` (`wayOf`, `castSpell`), `heroWay`, `outcome`, `score` and figures for endless.
- **Tests:** the finale beats every earlier wave over many seeds; the same seed gives the same waves in any order of asking; golem against weak and strong hits; king with and without guards; paladin ignores chest and ice; an endless round ends and its actions fit into storage.
- The winnable check for endless means: the simple plan beats 12 waves.

### 4. Traps and bomber
- **Files:** `dungeon-walls.utils.ts`, `dungeon-floor.utils.ts`, their effect functions.
- **Tests:** the ballista stops at rock and hits the whole line; the vent rests; the trapdoor spares chest carriers and bosses and drops nobody twice; a broken door is gone and the way goes on; the bomber's blast pays gold and returns chests, also when it kills the hero that is moving.

### 5. Support rooms
- **Files:** `dungeon-support.utils.ts`, their effect functions.
- **Tests:** workshops do not add up and do not help minions; a full prison takes nobody, prisoners leave no remains, life never exceeds 10; the altar only takes healthy minions during a wave.

### 6. Maps and finds
- **Files:** `dungeon-shapes.utils.ts`, `dungeon-finds.utils.ts`, `randomMountain` in `dungeon-create.utils.ts`.
- **Tests:** many mountains per shape pass `isPuzzle`; in a fork the ways to treasure and throne differ, and either branch can be filled; finds are never on granite or a vein; undo restores a find.
- **Limit:** `create` stays below 100 ms on average in Node for every combination of level and shape.

### 7. Panel, pictures, guide
- **Files:** all `*.component.tsx` and `*.css` of the game. No other package changes them.
- Tabs for Traps (8), Minions (6) and Rooms (7) above the palette; Dig stays visible. Reuse the arcade's tabs if they fit.
- Pictures for 8 buildings, 3 heroes and 3 finds, recognisable in black and white at tile size. Resting sign for all buildings that rest.
- Wave box with room for boss and escort; buttons for ransom, trade and sacrifice; disabled gate with its reason; current wizard price.
- Guide with all new things, the masters and the shapes.
- **Done when:** nothing scrolls or moves under a tap at 1024 × 768, checked with screenshots, and only affected tiles are drawn again.

### 8. Balance (alone, after 0 and 2 to 7)
Offer all buildings and options, then tune numbers only. Targets, with at least 100 rounds each:

| Measure | Easy | Normal | Hard |
|---|---|---|---|
| Simple plan wins, 12 waves | at least 95 % | 75–90 % | 50–70 % |
| Any single kind of building wins | – | at most 60 % | at most 35 % |
| Rounds that lose something in the finale | – | at least 25 % | at least 35 % |

- An arena, crypt or mine before wave 3 costs the simple plan at most 15 points on Normal.
- Masters and shapes stay within 10 points of Classic and Corridor.
- Plans with the new buildings are measured too; none may be useless or always best.
- Report targets that are missed instead of bending the rules. Measurements go into ADR 0015.

### 9. Scenarios
- **Files:** `dungeon-scenarios.constants.ts`, the scenario option in `dungeon-master.game.tsx`, goals in `outcome`, goal text in the panel.
- Mountains are written as rows of characters, so that they can be read and changed.
- **Done when:** every scenario has a stored list of actions that wins it, checked by a test. ADR 0016.

### 10. Release
README, screenshots, `CHANGELOG.md`, `docs/releases/v0.8.0.md`, version. `npm run check` and a played round per shape and master in the browser. Then a pull request into `main`; tagging stays with the user.

## 5. Rules for every subagent
1. Read `CLAUDE.md`, this plan and the ADRs 0003, 0007 and 0012 first. Build only your package.
2. Work in your own git worktree and on your own branch. First merge `AlexisRoe/Dungeon-Master-improvements` into it, then run `npm ci` and `npm run prepare`.
3. Change only your files. If a hook does not fit, report it instead of changing another package's file.
4. In `dungeon.constants.ts` and `dungeon-names.constants.ts` change only the entries of your package.
5. Write tests in new files next to the code; do not extend `dungeon.utils.test.ts`.
6. Use only the ADR number given here, and hand changelog lines over in your report instead of editing `CHANGELOG.md`.
7. Finish with `npm run check` and Conventional Commits. Never bypass the hooks, never push.
8. Report: what was built, test results, deviations from this plan, open questions.

The coordinator merges one package at a time, runs `npm run check` after each merge, and adds the finished buildings to the palette. Suggested order: 2, 3, 6, 4, 5, 7.

## 6. Risks
- **Stalling:** doors, tar, ice and trapdoors together may hold heroes for very long. Every wave must end within `SKIP_STEPS` in the simulation.
- **Hook conflicts:** `hurt` is used by bosses, prison and bomber. The merge after package 5 needs a test with all three.
