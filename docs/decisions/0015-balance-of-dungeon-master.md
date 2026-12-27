# 0015. The balance of Dungeon Master 0.8.0

Date: 2026-12-27 · Status: accepted

## Context
The new buildings, masters, shapes, lengths and bosses came with guessed numbers. Before them, waves 8 to 12 cost a defence that stood nothing, and wizards alone won nearly every round. Decided beforehand and kept: the waves before the last one keep their strength in a round of 12, the prices of the old rooms stay, a round starts with more than 22 gold, and further wizards cost more.

## How it was measured
`npm run balance` (ADR 0017). All plans use lightning, prisoners and altars, build only between waves, never dig, and close one branch of a fork.
- **simple:** the plan of the game itself: spikes, crossbows and up to 3 orcs.
- **simple+x:** the same, and one x first, after three waves.
- **single kinds**, e.g. only wizards.
- **mixed:** weighs all buildings against each other, with rooms, blockers and lines. A stand-in for a good player. It ignores gold chests, prisons and altars. In a fork it also builds beside the part that only some heroes use, so its results there are too low.

Numbers were tuned with other seeds than the ones measured here. 300 rounds per cell, 200 for mixed; a share is exact to about ± 6 points (± 7 for mixed).

## Decision
| Number | Before | Now | Why |
|---|---|---|---|
| Gold after a wave | 8 | 5 | Defences grew faster than the waves |
| Gold at the start | 30 | 38 | Makes up for it in the first waves |
| Extra price of wizards 1 to 5 | 0, 2, 6, 14, 26 | 0, 3, 9, 20, 40 | Wizards alone won too often |
| Last of 12 waves, share of the usual health | 1.12 | 1.6 | It was no climax |
| Last of 8 waves | 1.12 | 1.2 | |
| Growth per wave in a round of 8 | 20 | 12 | It was too hard |
| Health of the Warlord's minions | +30 % | +20 % | Up to 16 points better than Classic |
| Workshop | 8 gold | 18 gold | It doubles every crossbow beside it |
| Prison | 8 gold, 3 per prisoner | 14 gold, 1 per prisoner | It can be emptied again and again in a wave |
| Altar | 1 lightning per level, rests 10 | 3, rests 6 | It was not worth the minion |
| Flame vent | 1 damage | 2 | Too weak for its price |
| Trapdoor | 8 gold, rests 12, 9, 6 | 6 gold, rests 8, 6, 4 | Too weak for its price |
| Blast of a bomber | 8 | 12 | Too weak against later heroes |

The simple plan of the game now defends only the shared part of a fork. The health of the heroes per level of difficulty is unchanged.

## Results
Rounds won by the simple plan, and in brackets the rounds that reached the last wave and lost something in it:

| | Easy | Normal | Hard |
|---|---|---|---|
| 12 waves, corridor, Classic | 100 % (0) | 77 % (13) | 55 % (32) |
| 8 waves | 96 % (8) | 77 % (21) | 48 % (45) |
| Fork | 100 % (0) | 83 % (11) | 62 % (24) |
| Cavern | 98 % (3) | 90 % (9) | 63 % (34) |
| Necromancer | 99 % (2) | 69 % (17) | 43 % (38) |
| Warlord | 98 % (3) | 82 % (18) | 59 % (40) |
| Gate closed behind every hero | 100 % (0) | 91 % (0) | not possible |

| Other plans | Normal | Hard |
|---|---|---|
| Only wizards | 42 % | 17 % |
| Only crossbows | 35 % | 4 % |
| Only imps | 24 % | 9 % |
| Only orcs, spikes, goblins, ballistas or vents | 0 % | 0 % |
| simple + arena / crypt / kitchen | 80 / 78 / 82 % | 60 / 61 / 62 % |
| simple + mine | 89 % | 74 % |
| simple + workshop | 98 % | 87 % |
| simple + prison | 85 % | 70 % |
| simple + ballista / vent | 77 / 80 % | 60 / 63 % |
| simple + trapdoor / door | 80 / 79 % | 58 / 59 % |
| simple + bomber | 74 % | 51 % |
| spikes, crossbows, goblins | 48 % | 36 % |
| the same + altar | 78 % | 32 % |
| mixed | 99 % | 98 % |

A mixed plan puts a fifth of its gold into bombers, its largest share, and wins as often without wizards or without crossbows.

**Targets met:** wins of the simple plan on every level, every single kind, rooms after three waves, no wave of a round with 12 or 8 waves longer than one skip as long as the gate stays open.

**Targets missed**
- The last wave takes something in 13 % of the rounds on Normal and 32 % on Hard, instead of 25 % and 35 %. Heroes that get through mostly end the round, so a harder last wave costs wins one for one.
- The cavern on Normal is 13 points easier than the corridor, and the Necromancer on Hard 12 points harder than Classic; the target was 10. The simple plan uses none of the Necromancer's cheap undead.
- A workshop is still the best purchase beside crossbows, whatever it costs.

Making a mountain takes 4 to 26 ms on average and 65 ms at most in Node, over 60 mountains per combination of level, length and shape. In a fork on Hard 63 % of the mountains are rejected instead of 77 %.

## Consequences
- A good player still wins nearly every round, on Hard too. The waves before the last one cannot change that as long as they keep their strength; a fourth level or endless rounds can.
- Minions beside the way are still never attacked.
- Every measured endless round was lost: the simple plan after 35 waves at most (200 rounds on Easy and on Hard each), the mixed plan after 48 (16 rounds on Easy). Past wave 40 a single wave can take several skips; the longest took 1,471 steps.
- Measure again when a number changes.
