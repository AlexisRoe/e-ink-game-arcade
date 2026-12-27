import { range } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";
import {
  type Building,
  COSTS,
  FIGHTERS,
  type Level,
  MAP,
  MAX_LEVEL,
  TILES,
} from "./dungeon.constants";
import type { DungeonAction, DungeonPuzzle, DungeonState, Ground } from "./dungeon.types";
import { apply, isInRock, obstacle, outcome, start } from "./dungeon.utils";
import { heroWay, reachBetween } from "./dungeon-map.utils";
import { SEEDS } from "./dungeon-waves.utils";

/** Tiles of granite and gold veins in the mountain. */
const GRANITE = 13;
const VEINS = 8;

/** Column in which the first corridor turns. */
const TURN = { first: 3, choices: 7 } as const;

/** Buildings the simple plan uses. */
const PLANNED = ["spikes", "crossbow", "orc"] as const satisfies readonly Building[];

/** Most orcs of the simple plan. */
const MOST_ORCS = 3;

/** How much more spikes are worth than their reach tells: they hit every hero. */
const SPIKES_VALUE = 1.5;

/** A mountain with one corridor from the left edge to the treasure and the throne behind it. */
function randomMountain(level: Level, randomInt: RandomInt): DungeonPuzzle {
  const { cols, rows } = MAP;
  const from = randomInt(rows);
  // The rows differ, so that the corridor always has a bend.
  const to = (from + 2 + randomInt(rows - 3)) % rows;
  const turn = TURN.first + randomInt(TURN.choices);
  const floor = new Set([
    ...range(turn + 1).map((x) => from * cols + x),
    ...range(Math.abs(to - from)).map((i) => (Math.min(from, to) + i) * cols + turn),
    ...range(cols - turn).map((i) => to * cols + turn + i),
  ]);
  const grounds = range(TILES).map((cell): Ground => (floor.has(cell) ? "floor" : "rock"));
  const inside = shuffle(
    range(TILES).filter((cell) => !floor.has(cell)),
    randomInt,
  );

  for (const cell of inside.slice(0, GRANITE)) grounds[cell] = "granite";

  for (const cell of inside.slice(GRANITE, GRANITE + VEINS)) grounds[cell] = "vein";

  const throne = to * cols + cols - 1;

  return {
    level,
    grounds,
    entrance: from * cols,
    treasure: throne - 1,
    throne,
    seed: randomInt(SEEDS),
  };
}

/** The affordable work that covers the most of the heroes' way for its gold, or null. */
function bestWork(state: DungeonState): DungeonAction | null {
  const way = heroWay(state);
  const orcs = state.built.filter((item) => item?.kind === "orc").length;
  let best: DungeonAction | null = null;
  let bestValue = 0;

  for (const cell of range(TILES)) {
    const item = state.built[cell];

    for (const kind of PLANNED) {
      if (
        item ? item.kind !== kind || item.level === MAX_LEVEL : kind === "orc" && orcs >= MOST_ORCS
      )
        continue;

      if (!isInRock(kind) && !way.includes(cell)) continue;

      const action: DungeonAction = item
        ? { type: "improve", cell }
        : { type: "build", cell, kind };

      if (obstacle(state, action)) continue;

      const { damage, reach } = FIGHTERS[kind];
      const covered = way.filter((tile) => reachBetween(tile, cell) <= reach).length;
      const value = (covered * damage * (kind === "spikes" ? SPIKES_VALUE : 1)) / COSTS[kind];

      if (value > bestValue) {
        best = action;
        bestValue = value;
      }
    }
  }

  return best;
}

/** Plays a round with a simple plan that never digs: before every wave, spend all gold. */
export function autoPlay(puzzle: DungeonPuzzle): { actions: DungeonAction[]; end: DungeonState } {
  const actions: DungeonAction[] = [];
  let state = start(puzzle);

  while (!outcome(state)) {
    const next: DungeonAction = (state.isWave ? null : bestWork(state)) ?? {
      type: state.isGateOpen ? "finish" : "open",
    };
    actions.push(next);
    state = apply(state, next) as DungeonState;
  }

  return { actions, end: state };
}

/** Makes mountains until the simple plan can defend one, so every round can be won. */
export function create(level: Level, randomInt: RandomInt): DungeonPuzzle {
  while (true) {
    const puzzle = randomMountain(level, randomInt);

    if (outcome(autoPlay(puzzle).end) === "won") return puzzle;
  }
}
