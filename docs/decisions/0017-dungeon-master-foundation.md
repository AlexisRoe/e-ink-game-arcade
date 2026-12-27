# 0017. Room for more in Dungeon Master: rules version, hooks and a simulation

Date: 2026-12-27 · Status: accepted

## Context
Dungeon Master gets new buildings, heroes, maps, masters and lengths of a round (`docs/plans/dungeon-master-0.7.0.md`). Nearly all of them touch the same few functions, and each one changes how a stored round is replayed.

## Decision
- **Rules version:** the puzzle has `rules`. Only rounds with the current `RULES` are restored; all others are dropped, the history is kept. `RULES` goes up once per release that changes a rule.
- **All choices are in the puzzle** (`length`, `shape`, `master`, `finds`, `scenario`), because rules never see the options.
- **Waves on demand:** `waveOf(puzzle, index)` replaces the stored list, because an endless round has no last wave. It works out the waves before it, since a wave depends on them.
- **Hooks:** every family of rules has a file of its own, called from one place: economy, bosses, wall weapons, floor, support rooms, shapes and finds. Everything that hurts heroes goes through `hurt` in `dungeon-damage.utils.ts`.
- **Prices** come from `priceOf` (a new building, now) and `basePriceOf` (improving and refunds). A price that rises during a round so never raises a refund.
- **Effects** are a table with one function per building.
- **Finished things only:** the rules know every building and choice, but `dungeon-offers.constants.ts` decides what the player sees.
- **Simulation:** `npm run balance` plays rounds with simple plans and prints wins, losses and steps per wave. It uses the real rules through Vite, at most half of the processors, and is not part of the tests.

## Checked
The refactoring did not change a rule: 120 rounds of the simple plan (40 per level) and 120 rounds with 21,494 random actions over all 13 buildings gave the same mountains, states and effect texts before and after.

## Consequences
- A new building needs entries in the constants, names, pictures and effects; TypeScript lists what is missing.
- Rounds stored before this change are dropped when they are opened.
- Mountains in tests start from `CLASSIC` (`src/test/dungeon.utils.ts`).
