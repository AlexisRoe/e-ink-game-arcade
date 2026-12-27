# 0017. The balance of Dungeon Master 1.0.0

Date: 2026-12-27 · Status: accepted

## Context
The new buildings, masters, shapes, lengths and bosses came with guessed numbers. Before them, waves 8 to 12 cost a defence that stood nothing, and wizards alone won nearly every round. Decided beforehand and kept: the prices of the old rooms stay, a round starts with more than 22 gold, and further wizards cost more.

After a first run of measurements, a good player still won 98 % on Hard, a workshop was the best purchase at any price, a prison could be emptied again and again in a wave, and minions beside the way were never attacked. So four rules changed, and everything was measured again:
- **Hard only:** from the eighth wave on, every hero but a boss and its escort has 45 % more health, for the same gold. More heroes instead would bring more gold, and so pay for the defence against them: with up to 60 more health per wave the simple plan won as often as before. Easy and Normal keep their waves. An endless round on Hard starts like one of 12 waves, and its later waves stay tougher. In a round of 8, only the last wave would be affected, and it has a boss, so nothing changes. The last wave is always the strongest.
- **Workshop:** 1 more damage per trap, whatever its level.
- **Prison:** ransom and trade only while no wave runs.
- **Archer:** from the fourth wave on, half of the waves with warriors swap half of them, by health, for archers. In every step in which it is not held up, an archer shoots the closest minion up to 2 tiles away for 2 damage, also beside the way, and walks on. It spares doors, gold chests and skeletons. It never comes with a boss.

## How it was measured
`npm run balance` (ADR 0019). All plans use lightning, prisoners and altars, build only between waves, never dig, and close one branch of a fork.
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
| Last of 12 waves, share of the usual health | 1.12 | 1.6, on Hard 1.3 | It was no climax; on Hard the waves before it already cost life |
| Last wave, at least this much above the strongest before | 5 % | 2 % | Leaves room for the tougher waves on Hard |
| Health of late heroes on Hard | × 1 | × 1.45 | Waves 8 to 11 cost nothing |
| Last of 8 waves | 1.12 | 1.2 | |
| Growth per wave in a round of 8 | 20 | 12 | It was too hard |
| Health of the Warlord's minions | +30 % | +20 % | Up to 16 points better than Classic |
| Workshop | 8 gold | 12 gold | Still among the best purchases |
| Prison | 8 gold, 3 per prisoner | 10 gold, 3 per prisoner | It pays for itself in two waves |
| Altar | 1 lightning per level, rests 10 | 3, rests 6 | It was not worth the minion |
| Flame vent | 1 damage | 2 | Too weak for its price |
| Trapdoor | 8 gold, rests 12, 9, 6 | 6 gold, rests 8, 6, 4 | Too weak for its price |
| Blast of a bomber | 8 | 12 | Too weak against later heroes |

The simple plan of the game now defends only the shared part of a fork. The health of the heroes per level of difficulty is unchanged.

## Results
Rounds won by the simple plan, and in brackets the rounds that reached the last wave and lost something in it:

| | Easy | Normal | Hard |
|---|---|---|---|
| 12 waves, corridor, Classic | 100 % (1) | 83 % (13) | 57 % (24) |
| 8 waves | 98 % (5) | 77 % (23) | 52 % (43) |
| Fork | 100 % (0) | 90 % (8) | 65 % (19) |
| Cavern | 99 % (1) | 90 % (10) | 57 % (32) |
| Necromancer | 98 % (2) | 78 % (15) | 44 % (30) |
| Warlord | 99 % (1) | 80 % (20) | 51 % (41) |
| Gate closed behind every hero | 100 % (0) | 96 % (0) | not possible |

Rounds on Hard that reached the eighth wave and lost something in waves 8 to 11: 15 % (corridor), 8 % (fork), 23 % (cavern), 20 % (Necromancer) and 18 % (Warlord). With the numbers of the first run it was 3 % in the corridor (400 rounds).

| Other plans | Normal | Hard |
|---|---|---|
| Only wizards | 30 % | 13 % |
| Only crossbows | 36 % | 9 % |
| Only imps | 16 % | 6 % |
| Only orcs, spikes, goblins, ballistas or vents | 0 % | 0 % |
| simple + arena / crypt / kitchen | 88 / 85 / 89 % | 59 / 61 / 65 % |
| simple + mine | 94 % | 72 % |
| simple + workshop | 94 % | 74 % |
| simple + prison | 88 % | 62 % |
| simple + ballista / vent | 82 / 87 % | 59 / 63 % |
| simple + trapdoor / door | 80 / 84 % | 59 / 60 % |
| simple + bomber | 83 % | 59 % |
| spikes, crossbows, goblins | 46 % | 32 % |
| the same + altar | 82 % | 40 % |
| mixed | 99 % | 97 % |
| mixed without wizards / without crossbows | 97 / 99 % | 94 / 97 % |

**Targets met:** wins of the simple plan on every level, every single kind, rooms after three waves, no building that is useless or always best, no stalled wave in a round with 12 or 8 waves, and clearly more losses in waves 8 to 11 on Hard.

**Targets missed**
- The last wave of 12 takes something in 13 % of the rounds on Normal and 24 % on Hard, instead of 25 % and 35 %. Heroes that get through mostly end the round, so a harder last wave costs wins one for one. On Hard the losses moved to the waves before it.
- The Necromancer on Hard is 13 points harder than Classic; the target was 10. The simple plan uses none of the cheap undead.
- A good player still wins 97 % on Hard.

Making a mountain takes 4 to 46 ms on average and 210 ms at most in Node, over 60 mountains per combination of level, length and shape. The slowest are caverns on Hard, where it takes about 1.5 times as long as with the numbers of the first run.

## Consequences
- A good player still wins nearly every round, on Hard too: tougher waves cost weak defences the round long before they trouble a strong one. A fourth level or endless rounds can change that.
- Minions beside the way are safe from everybody but archers.
- A hero can have more health than its strength tells, so the health of a wave has to be counted with `healthOfWave`.
- Every measured endless round was lost: the simple plan after 35 waves at most on Easy and 31 on Hard (200 rounds each), the mixed plan after 42 (16 rounds on Easy). Late waves can take more than one skip; the longest took 328 steps.
- Measure again when a number changes.
