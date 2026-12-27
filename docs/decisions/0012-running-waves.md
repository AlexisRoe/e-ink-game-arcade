# 0012. Waves that follow each other, and a gate that can be closed

Date: 2026-12-27 · Status: accepted

## Context
Dungeon Master had eight fixed raids, each stronger than the last, and nothing could be built during a raid. There was little time to build something large, and every round felt the same.

## Decision
- Time runs while the gate is open or heroes are inside. A closed gate only stops newcomers; with an empty dungeon everything stands still, also cooldowns. Waves follow each other after a short break, and a round has 12.
- The dungeon can be changed at any time, but not on a tile somebody stands on. A way must stay open from the entrance and from every hero inside.
- The puzzle has a `seed`. Waves, spells and the gold of mines are drawn from the seed, the step and the tile, never from a stored generator. So a replay (ADR 0003) is exact, and undo cannot change the luck.
- Hard waves are always followed by a calm one. Crowds, elites, thieves and mixed waves take turns.
- Kitchen and crypt work during a wave and then rest. In a fight a kitchen waits until a minion is below half its health, so that a scratch does not waste it.
- A hero that was frozen is safe from ice for some steps; several wizards could otherwise stop everybody for good. Clerics tire after 200 steps, so every fight ends.
- The refund depends on the health left. Otherwise removing and rebuilding would be a cheap way to heal.
- `retryActions` also gets the puzzle, because an opened gate no longer marks the start of a wave. A lost round goes back to before its last wave, with the gate closed.

## Balance
Measured with 40 mountains per level whose waves were drawn again, so that they were not chosen to be winnable. Rounds won by plans that never dig and spend all gold before every wave:

| Plan | Easy | Normal | Hard |
|---|---|---|---|
| spikes, crossbows, orcs | 100 % | 80 % | 53 % |
| the same with one wizard | 100 % | 93 % | 75 % |
| the same with one necromancer | 100 % | 82 % | 57 % |
| the same with two mines | 100 % | 95 % | 70 % |
| crossbows only | 95 % | 50 % | 15 % |
| every other single kind | up to 72 % | up to 45 % | up to 25 % |

With 40 rounds each, differences of a few per cent mean nothing; the necromancer is not proven to help this simple plan.

## Consequences
- Rounds stored before this change have no seed and are dropped when they are opened. The history is kept.
- Closing the gate after every hero makes a wave easier. This is accepted: the player chooses the pace. Lightning is only refilled per wave.
