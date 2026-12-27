import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { range, withItem } from "@/utils/grid.utils";
import {
  BOLTS,
  BUILDINGS,
  type Building,
  CHESTS,
  COSTS,
  GOLD,
  LEVELS,
  LIFE,
  MAX_LEVEL,
  ROOMS,
  type Room,
  SCORES,
  SKIP_STEPS,
  TILES,
  WAVES,
} from "./dungeon.constants";
import type { Built, DungeonAction, DungeonPuzzle, DungeonState, Ground } from "./dungeon.types";
import { besides, isOpen, isTaken, withGround } from "./dungeon-map.utils";
import { isLost, isRunning, playStep, strike } from "./dungeon-raid.utils";
import { fullHealth } from "./dungeon-rooms.utils";
import { SEEDS, wavesOf } from "./dungeon-waves.utils";

/** Everything a tile can be made of. */
const GROUNDS: readonly Ground[] = ["floor", "rock", "vein", "granite"];

/** Share of the price that is paid back for a removed building. */
const REFUND = 0.5;

/** True for a stored mountain with an open way to the treasure and the throne. */
export function isPuzzle(value: unknown): value is DungeonPuzzle {
  if (!isObject(value) || !isOneOf(value.level, Object.keys(LEVELS))) return false;

  const { grounds, entrance, treasure, throne } = value;
  const isTile = (cell: unknown): cell is number => isInt(cell, 0, TILES - 1);

  return (
    isInt(value.seed, 0, SEEDS - 1) &&
    Array.isArray(grounds) &&
    grounds.length === TILES &&
    grounds.every((ground): ground is Ground => isOneOf(ground, GROUNDS)) &&
    isTile(entrance) &&
    isTile(treasure) &&
    isTile(throne) &&
    new Set([entrance, treasure, throne]).size === 3 &&
    [entrance, treasure, throne].every((cell) => grounds[cell] === "floor") &&
    isOpen({ grounds, entrance, treasure, throne })
  );
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is DungeonAction {
  if (!isObject(value)) return false;

  if (isOneOf(value.type, ["open", "close", "step", "finish"])) return true;

  return (
    isInt(value.cell, 0, TILES - 1) &&
    (isOneOf(value.type, ["dig", "fill", "improve", "remove", "bolt"]) ||
      (value.type === "build" && isOneOf(value.kind, BUILDINGS)))
  );
}

/** The mountain before the first change. */
export function start({
  level,
  grounds,
  entrance,
  treasure,
  throne,
  seed,
}: DungeonPuzzle): DungeonState {
  return {
    level,
    grounds,
    entrance,
    treasure,
    throne,
    seed,
    waves: wavesOf(seed),
    built: range(TILES).map(() => null),
    gold: GOLD.start,
    chests: CHESTS,
    life: LIFE,
    beaten: 0,
    isGateOpen: false,
    isWave: false,
    heroes: [],
    queue: [],
    skeletons: [],
    remains: 0,
    clock: 0,
    step: 0,
    pause: 0,
    bolts: BOLTS.perWave,
    works: 0,
    newWorks: 0,
  };
}

/** Lost without the master or the treasure, won when every wave is beaten back. */
export function outcome(state: DungeonState): Outcome | null {
  if (isLost(state)) return "lost";

  return state.beaten === WAVES ? "won" : null;
}

/** Points for what is left. */
export const score = ({ chests, life }: DungeonState): number =>
  chests * SCORES.chest + life * SCORES.life;

/** True for a room. */
export const isRoom = (kind: Building): kind is Room => isOneOf(kind, ROOMS);

/** True for buildings that are set into the rock instead of on the floor. */
export const isInRock = (kind: Building): boolean => isRoom(kind) || kind === "crossbow";

/** Gold paid back for a removed building; less for a wounded minion or a robbed gold chest. */
export function refundOf(item: Pick<Built, "kind" | "level" | "health">): number {
  const full = fullHealth(item);
  const share = full === 0 ? 1 : item.health / full;

  return Math.floor(COSTS[item.kind] * item.level * REFUND * share);
}

/** Why something cannot be done on a tile. */
export type Obstacle =
  | "gold"
  | "taken"
  | "special"
  | "granite"
  | "unreachable"
  | "needs-rock"
  | "needs-floor"
  | "closes-way"
  | "occupied"
  | "fallen"
  | "highest";

/** True for the entrance, the treasure and the throne, which stay as they are. */
const isSpecial = ({ entrance, treasure, throne }: DungeonPuzzle, cell: number): boolean =>
  [entrance, treasure, throne].includes(cell);

/** What is in the way of digging, filling, building or improving, or null when it can be done. */
export function obstacle(
  state: DungeonState,
  action: Extract<DungeonAction, { cell: number }>,
): Obstacle | null {
  const { grounds, built, gold } = state;
  const { cell } = action;
  const ground = grounds[cell];
  const item = built[cell];

  if (isSpecial(state, cell)) return "special";

  if (action.type === "improve") {
    if (!item || isRoom(item.kind) || item.level === MAX_LEVEL) return "highest";

    if (fullHealth(item) > 0 && item.health === 0) return "fallen";

    return COSTS[item.kind] > gold ? "gold" : null;
  }

  if (item) return "taken";

  if (ground === "granite") return "granite";

  if (isTaken(state, cell)) return "occupied";

  switch (action.type) {
    case "dig":
      if (ground === "floor") return "needs-rock";

      if (!besides(cell).some((next) => grounds[next] === "floor")) return "unreachable";

      return GOLD.dig > gold ? "gold" : null;
    case "fill":
      if (ground !== "floor") return "needs-floor";

      if (
        !isOpen(
          { ...state, grounds: withGround(grounds, cell, "rock") },
          state.heroes.map(({ at }) => at),
        )
      ) {
        return "closes-way";
      }

      return GOLD.fill > gold ? "gold" : null;
    case "build":
      if (isInRock(action.kind)) {
        if (ground === "floor") return "needs-rock";

        if (!besides(cell).some((next) => grounds[next] === "floor")) return "unreachable";
      } else if (ground !== "floor") {
        return "needs-floor";
      }

      return COSTS[action.kind] > gold ? "gold" : null;
    default:
      return null;
  }
}

/** State after a change of the dungeon. */
const changed = (state: DungeonState, change: Partial<DungeonState>): DungeonState => ({
  ...state,
  ...change,
  works: state.works + 1,
  newWorks: state.newWorks + 1,
});

/** Changes the dungeon; null when it is not possible. */
function work(
  state: DungeonState,
  action: Extract<DungeonAction, { cell: number }>,
): DungeonState | null {
  const { grounds, built, gold } = state;
  const { cell } = action;
  const item = built[cell];

  if (action.type === "remove") {
    return item
      ? changed(state, { built: withItem(built, cell, null), gold: gold + refundOf(item) })
      : null;
  }

  if (action.type === "bolt" || obstacle(state, action)) return null;

  switch (action.type) {
    case "dig":
      return changed(state, {
        grounds: withGround(grounds, cell, "floor"),
        gold: gold - GOLD.dig + (grounds[cell] === "vein" ? GOLD.vein : 0),
      });
    case "fill":
      return changed(state, {
        grounds: withGround(grounds, cell, "rock"),
        gold: gold - GOLD.fill,
      });
    case "build": {
      const { kind } = action;
      const health = fullHealth({ kind, level: 1 });

      return changed(state, {
        built: withItem(built, cell, { kind, level: 1, health, readyAt: 0 }),
        gold: gold - COSTS[kind],
      });
    }
    case "improve": {
      if (!item) return null;

      const better = { ...item, level: item.level + 1 };
      // The new level brings its own health; old wounds stay.
      const health = item.health + fullHealth(better) - fullHealth(item);

      return changed(state, {
        built: withItem(built, cell, { ...better, health }),
        gold: gold - COSTS[item.kind],
      });
    }
  }
}

/** Plays to the end of the wave, or until time stands still. */
function skip(state: DungeonState): DungeonState {
  let next = playStep(state);

  for (let steps = 1; steps < SKIP_STEPS; steps++) {
    if (next.beaten > state.beaten || isLost(next) || !isRunning(next)) break;

    next = playStep(next);
  }

  return next;
}

/** Changes the dungeon, moves the gate and lets time pass. */
export function apply(state: DungeonState, action: DungeonAction): DungeonState | null {
  if (outcome(state)) return null;

  // Only what was done since time last ran can be taken back.
  const current = { ...state, newWorks: 0 };

  switch (action.type) {
    case "open":
      return state.isGateOpen ? null : { ...current, isGateOpen: true };
    case "close":
      return state.isGateOpen ? { ...current, isGateOpen: false } : null;
    case "step":
      return isRunning(state) ? playStep(current) : null;
    case "finish":
      return isRunning(state) ? skip(current) : null;
    case "bolt":
      return strike(current, action.cell);
    default:
      return work(state, action);
  }
}

/**
 * Everything before the lost wave came in, with the gate closed, so that only this wave is played
 * again and there is time to prepare for it.
 */
export function beforeLastWave(
  actions: readonly DungeonAction[],
  puzzle: DungeonPuzzle,
): readonly DungeonAction[] {
  let state = start(puzzle);
  let kept = 0;
  let isGateOpen = false;

  for (const [index, action] of actions.entries()) {
    const next = apply(state, action);

    if (!next) break;

    if (!state.isWave && (next.isWave || next.beaten > state.beaten || isLost(next))) {
      kept = index;
      isGateOpen = state.isGateOpen;
    }

    state = next;
  }

  const before = actions.slice(0, kept);

  if (!isGateOpen) return before;

  // Without an opening at the end, the last changes can still be taken back.
  return before.at(-1)?.type === "open" ? before.slice(0, -1) : [...before, { type: "close" }];
}
