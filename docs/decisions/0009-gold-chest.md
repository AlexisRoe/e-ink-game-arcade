# 0009. A gold chest that lures heroes

Date: 2026-12-27 · Status: accepted

## Context
In Dungeon Master the way of the heroes could only be changed with rock. A trap should lead them astray for a while.

## Decision
- The gold chest is a trap on the floor with health. Its stored id is `decoy`, because `chests` and `hasChest` already mean the treasure.
- Every hero without a stolen chest goes to the closest gold chest in reach, also knights and champions, and hits it. An empty chest vanishes within the step and has to be bought again. One that survives a raid keeps its damage.
- A chest out of reach is ignored. The dots show the way by all gold chests to the treasure and the throne.
- The throne is no longer part of a way to another goal. Before, a hero beside it on a side path could attack the master by mistake.
- The plan that proves that a mountain can be defended does not use gold chests, so the mountains stay the same.

## Balance
Measured with 100 random mountains per level, including those the arcade would reject. Rounds won by a plan that spends all gold, without and with one gold chest per raid (from the third raid on) on a side path next to its traps:

| Health, gold | Normal | Hard |
|---|---|---|
| no chest | 98 % | 43 % |
| 30, 4 (chosen) | 95 % | 59 % |
| 30, 5 | 90 % | 55 % |
| 40, 5 | 97 % | 66 % |

With 20 health the chest was not worth its gold: in a separate run with 150 mountains it lowered the wins at 5 gold from 96 % to 83 % on normal and from 43 % to 34 % on hard. Gold chests alone never survive the second raid.

## Consequences
A stored round can end differently when heroes met the throne from a side path; it stays playable.
