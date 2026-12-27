# 0014. Endless rounds, and settings that can be compared

Date: 2026-12-27 · Status: accepted

## Context
Dungeon Master gets endless rounds and scenarios. An endless round is always lost in the end, so it never set a best score and lowered the share of wins. The best values of a game mixed all of its settings. "Change the plan" would let a player repeat the last wave of an endless round for any score. A scenario fixes all rules, so the other settings mean nothing beside it.

## Decision
- The contract (ADR 0003) gets optional members, so other games stay as they are: `isEndless` and `canRetry`, both asked with the options of the round, and `isDropdown` and `isExclusive` for an option.
- A history entry of an endless round has `isEndless: true`. The field is new and optional, so older entries stay valid without a migration.
- Endless rounds count as played and for the best score. They do not count for wins, the share of wins, streaks, best time and fewest moves.
- In the history, a second dropdown filters by the recorded settings of the chosen game. It compares the stored text, which old entries have too, and only appears when there is a choice.
- An exclusive option replaces all others while it is not at its initial choice. The other fields are disabled but keep their values, and only the exclusive choice is recorded. At its initial choice it is not named at all.

## Consequences
A renamed choice starts a new group in the history, because old entries keep their text. The game itself must ignore its other options while an exclusive one is chosen.
