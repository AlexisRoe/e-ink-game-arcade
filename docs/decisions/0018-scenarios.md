# 0018. Scenarios of Dungeon Master

Date: 2026-12-27 · Status: accepted

## Context
Random rounds teach little, and with 21 buildings a new player does not know where to start. Hand-made dungeons can introduce one idea after the other. They must stay winnable when numbers change, and must not need storage or a screen of their own.

## Decision
- A scenario is one entry in `dungeon-scenarios.constants.ts`: its map in characters, waves, gold, level, master, allowed buildings, an optional limit of buildings, and a goal. The goals are to survive, to lose no chest and to lose no life.
- The puzzle stores the id and the mountain. `isPuzzle` only accepts the mountain as it is written, so a changed scenario drops its open round. Everything else is looked up by the id. The seed is fixed, so a plan has the same result each time.
- The choice is an exclusive dropdown (ADR 0016) that replaces all other settings. The history shows its title.
- A missed goal ends the round like a lost master, inside `isLost`, so that skipping and "Change the plan" work without exceptions.
- The panel shows the goal in the line of the master's power, and the idea in place of the hint until time starts.
- The list of choices opens upwards in two columns, because the dialog would cut off nine rows below the field.
- Progress is not marked. The history can be filtered by scenario, because each title is a setting of its own.

## Winnable
`npm run scenarios` plays random plans in every scenario: some buildings, a few extras, and work on the mountain before the first wave. It prints how often plans win with and without the idea of the scenario, and `--write` stores the shortest win that follows the idea in `src/test/dungeon-solutions.json`. The tests only replay these. After a change of rules or numbers, run it with `--write`; if nothing is found, or the simple plan of the game wins from the third scenario on, change the scenario.

## Consequences
Removing or renaming an id drops its open round. A new title starts a new group in the history.
