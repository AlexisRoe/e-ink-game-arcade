# 0007. An action game in steps, and a dungeon the player builds

Date: 2026-12-27 · Status: accepted; for the raids of Dungeon Master see 0012; Defender was removed, see 0013

## Context
Defender (1981) is a fast side scroller with smooth movement, which e-ink cannot show. Dungeon Master is a tower defense in which the player shapes the way of the enemies, so the game cannot know in advance how a round will look.

## Decision
- Defender runs in steps on a grid. Each step is a stored action, also the ones in which the player does nothing (`wait`), so ADR 0003 holds. Its random numbers follow from a seed in the puzzle.
- Unlike in the original, the ship always flies to the right and enemies only come from there. The world stays a ring, so whatever was passed comes back from the right, and people can still be saved.
- The player chooses the pace: in turns, 600 ms or 300 ms per step. Time starts with the first command and stops with a dialog, in the background and with Pause. This is the only game in which the screen changes without end; "in turns" is there for slow displays.
- An endless round ends after 19,000 steps, because no more than 20,000 actions are read from storage.
- `BoardProps.isPaused` tells a board that a dialog covers it.
- Defender is not checked for being winnable, like the original. `defender-pilot.utils.ts` is only used by tests and screenshots.
- In Dungeon Master a way from the entrance to the treasure and the throne must always stay open. Mountains are only used when a simple plan without any digging can defend them.
- The numbers were balanced with simulated plans: one kind of building alone should fail on normal, and hard needs minions with rooms.

## Consequences
A change to the rules of either game can invalidate stored rounds. The balance of Dungeon Master should be measured again when a number changes.
