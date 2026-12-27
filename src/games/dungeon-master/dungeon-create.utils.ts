import { range } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";
import {
  type Building,
  FIGHTERS,
  type Level,
  MAX_LEVEL,
  RULES,
  TILES,
  WAVES,
} from "./dungeon.constants";
import type {
  DungeonAction,
  DungeonPuzzle,
  DungeonState,
  Ground,
  WorkAction,
} from "./dungeon.types";
import { apply, obstacle, outcome, start } from "./dungeon.utils";
import { basePriceOf, priceOf } from "./dungeon-economy.utils";
import { placeFinds } from "./dungeon-finds.utils";
import { distancesTo, heroWay, reachBetween, wayTo, withGround } from "./dungeon-map.utils";
import { isInRock } from "./dungeon-rooms.utils";
import { LAYOUTS } from "./dungeon-shapes.utils";
import { SEEDS } from "./dungeon-waves.utils";

/** Tiles of granite and gold veins in the mountain. */
const GRANITE = 13;
const VEINS = 8;

/** Buildings the simple plan uses. */
const PLANNED = ["spikes", "crossbow", "orc"] as const satisfies readonly Building[];

/** Most orcs of the simple plan. */
const MOST_ORCS = 3;

/** How much more spikes are worth than their reach tells: they hit every hero. */
const SPIKES_VALUE = 1.5;

/** What can be chosen for a round; everything but the level has a usual value. */
export interface Setup extends Partial<Pick<DungeonPuzzle, "length" | "shape" | "master">> {
  /** Level of difficulty. */
  readonly level: Level;
}

/** A mountain with a way in the chosen shape, granite, gold veins and finds. */
function randomMountain(
  { level, length = "12", shape = "corridor", master = "classic" }: Setup,
  randomInt: RandomInt,
): DungeonPuzzle {
  const { floor, ...places } = LAYOUTS[shape](randomInt);
  const grounds = range(TILES).map((cell): Ground => (floor.has(cell) ? "floor" : "rock"));
  const inside = shuffle(
    range(TILES).filter((cell) => !floor.has(cell)),
    randomInt,
  );

  for (const cell of inside.slice(0, GRANITE)) grounds[cell] = "granite";

  for (const cell of inside.slice(GRANITE, GRANITE + VEINS)) grounds[cell] = "vein";

  const mountain = {
    rules: RULES,
    level,
    length,
    shape,
    master,
    scenario: null,
    grounds,
    ...places,
    seed: randomInt(SEEDS),
  };

  return { ...mountain, finds: placeFinds(mountain, randomInt) };
}

/** Tiles that treasure hunters and those who want the throne walk on alike. */
function sharedWay(
  state: Pick<DungeonState, "grounds" | "throne" | "treasure" | "entrance">,
): number[] {
  const [toTreasure, toThrone] = [state.treasure, state.throne].map((goal) =>
    wayTo(distancesTo(state, goal), state.entrance),
  );

  return toTreasure?.filter((cell) => toThrone?.includes(cell)) ?? [];
}

/** The tile to fill that sends all heroes the same way for as long as possible, or null. */
function closedBranch(state: DungeonState): WorkAction | null {
  let best: WorkAction | null = null;
  let longest = sharedWay(state).length;

  for (const cell of heroWay(state)) {
    const action: WorkAction = { type: "fill", cell };

    if (obstacle(state, action)) continue;

    const shared = sharedWay({ ...state, grounds: withGround(state.grounds, cell, "rock") }).length;

    if (shared > longest) {
      best = action;
      longest = shared;
    }
  }

  return best;
}

/**
 * The affordable work that covers the most of the heroes' way for its gold, or null. In a fork it
 * closes a branch first, because there is not enough gold to defend both, and then only defends the
 * part of the way that all heroes share.
 */
export function bestWork(state: DungeonState): WorkAction | null {
  if (state.shape === "fork" && state.works === 0) {
    const fill = closedBranch(state);

    if (fill) return fill;
  }

  const way = state.shape === "fork" ? sharedWay(state) : heroWay(state);
  const orcs = state.built.filter((item) => item?.kind === "orc").length;
  let best: WorkAction | null = null;
  let bestValue = 0;

  for (const cell of range(TILES)) {
    const item = state.built[cell];

    for (const kind of PLANNED) {
      if (
        item ? item.kind !== kind || item.level === MAX_LEVEL : kind === "orc" && orcs >= MOST_ORCS
      )
        continue;

      if (!isInRock(kind) && !way.includes(cell)) continue;

      const action: WorkAction = item ? { type: "improve", cell } : { type: "build", cell, kind };

      if (obstacle(state, action)) continue;

      const price = item ? basePriceOf(state.master, kind) : Math.max(1, priceOf(state, kind));
      const { damage, reach } = FIGHTERS[kind];
      const covered = way.filter((tile) => reachBetween(tile, cell) <= reach).length;
      const value = (covered * damage * (kind === "spikes" ? SPIKES_VALUE : 1)) / price;

      if (value > bestValue) {
        best = action;
        bestValue = value;
      }
    }
  }

  return best;
}

/**
 * Plays a round with a simple plan that never digs, and only fills one tile in a fork: before every
 * wave, spend all gold. It stops after `most` waves, for rounds without end.
 */
export function autoPlay(
  puzzle: DungeonPuzzle,
  most = WAVES,
): { actions: DungeonAction[]; end: DungeonState } {
  const actions: DungeonAction[] = [];
  let state = start(puzzle);

  while (!outcome(state) && state.beaten < most) {
    const next: DungeonAction = (state.isWave ? null : bestWork(state)) ?? {
      type: state.isGateOpen ? "finish" : "open",
    };
    actions.push(next);
    state = apply(state, next) as DungeonState;
  }

  return { actions, end: state };
}

/**
 * Makes mountains until the simple plan can defend one, so every round can be won. An endless one
 * has to stand as long as an ordinary round.
 */
export function create(setup: Setup, randomInt: RandomInt): DungeonPuzzle {
  while (true) {
    const puzzle = randomMountain(setup, randomInt);

    if (outcome(autoPlay(puzzle).end) !== "lost") return puzzle;
  }
}
