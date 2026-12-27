import { range } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";
import {
  apply,
  coverage,
  LAND,
  type Level,
  MAX_LEVEL,
  outcome,
  type SiegeAction,
  type SiegePuzzle,
  type SiegeState,
  start,
  TILES,
  TOWER_KINDS,
  TOWERS,
} from "./siege.utils";

/** Columns in which the road turns up or down; a free column between them is left for towers. */
const TURNS = [1, 3, 5, 7];

/** Fewest rows the road covers per turn. */
const MIN_CLIMB = 3;

/** How much more a hit on everybody is worth to the planner. */
const HITS_ALL_VALUE = 2;

/** A road that winds from the left edge to a castle at the right one. */
function randomRoad(randomInt: RandomInt): number[] {
  const { cols, rows } = LAND;
  const road: number[] = [];
  let row = randomInt(rows);

  for (const x of range(cols)) {
    road.push(row * cols + x);

    if (!TURNS.includes(x)) continue;

    const from = row;
    const goals = range(rows).filter((goal) => Math.abs(goal - from) >= MIN_CLIMB);
    const goal = goals[randomInt(goals.length)] ?? from;

    while (row !== goal) {
      row += Math.sign(goal - row);
      road.push(row * cols + x);
    }
  }

  return road;
}

/** The affordable building that covers the most road for its gold, or null. */
function bestBuild(state: SiegeState): SiegeAction | null {
  let best: SiegeAction | null = null;
  let bestValue = 0;

  for (const cell of range(TILES)) {
    if (state.road.includes(cell)) continue;

    const tower = state.towers[cell];

    for (const kind of tower ? [tower.kind] : TOWER_KINDS) {
      const { cost, reach, damage, hitsAll } = TOWERS[kind];

      if (cost > state.gold || tower?.level === MAX_LEVEL) continue;

      const value =
        (coverage(state.road, cell, reach) * damage * (hitsAll ? HITS_ALL_VALUE : 1)) / cost;

      if (value > bestValue) {
        best = tower ? { type: "upgrade", cell } : { type: "build", cell, kind };
        bestValue = value;
      }
    }
  }

  return best;
}

/** Plays a round with a simple plan: before every wave, spend all gold on the best places. */
export function autoPlay(puzzle: SiegePuzzle): { actions: SiegeAction[]; end: SiegeState } {
  const actions: SiegeAction[] = [];
  let state = start(puzzle);

  while (!outcome(state)) {
    const next: SiegeAction = state.isFighting
      ? { type: "finish" }
      : (bestBuild(state) ?? { type: "horn" });
    actions.push(next);
    state = apply(state, next) as SiegeState;
  }

  return { actions, end: state };
}

/** Lays roads until the simple plan can hold the castle, so every siege can be won. */
export function create(level: Level, randomInt: RandomInt): SiegePuzzle {
  while (true) {
    const puzzle = { level, road: randomRoad(randomInt) };

    if (outcome(autoPlay(puzzle).end) === "won") return puzzle;
  }
}
