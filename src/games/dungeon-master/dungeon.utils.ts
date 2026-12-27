import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { range, withItem } from "@/utils/grid.utils";
import {
  BUILDINGS,
  CHESTS,
  FIND_KINDS,
  FINDS,
  GOLD,
  LENGTHS,
  LEVELS,
  LIFE,
  MASTERS,
  MAX_LEVEL,
  MOST_ACTS,
  RULES,
  SCORES,
  SHAPES,
  SKIP_STEPS,
  TILES,
} from "./dungeon.constants";
import type {
  DungeonAction,
  DungeonPuzzle,
  DungeonState,
  Find,
  Ground,
  RoomAction,
  WorkAction,
} from "./dungeon.types";
import { basePriceOf, boltsPerWave, canClose, priceOf, refundOf } from "./dungeon-economy.utils";
import { unearth } from "./dungeon-finds.utils";
import { besides, isOpen, isTaken, withGround } from "./dungeon-map.utils";
import { isLost, isRunning, playStep, strike } from "./dungeon-raid.utils";
import { fullHealth, isInRock, isRoom } from "./dungeon-rooms.utils";
import { isAllowed, isFull, matchesScenario, scenarioOf } from "./dungeon-scenarios.utils";
import { ransom, sacrifice, trade } from "./dungeon-support.utils";
import { SEEDS, waveCount } from "./dungeon-waves.utils";

/** Everything a tile can be made of. */
const GROUNDS: readonly Ground[] = ["floor", "rock", "vein", "granite"];

/** Actions that use a room. */
const ROOM_ACTIONS = ["ransom", "trade", "sacrifice"] as const;

/** True for stored finds: a few different tiles of plain rock. */
const areFinds = (value: unknown, grounds: readonly unknown[]): value is Find[] =>
  Array.isArray(value) &&
  value.length <= FINDS.count &&
  value.every(
    (find) =>
      isObject(find) &&
      isInt(find.cell, 0, TILES - 1) &&
      grounds[find.cell] === "rock" &&
      isOneOf(find.kind, FIND_KINDS),
  ) &&
  new Set(value.map(({ cell }) => cell)).size === value.length;

/**
 * True for a stored mountain of the current rules with an open way to the treasure and the throne.
 */
export function isPuzzle(value: unknown): value is DungeonPuzzle {
  if (
    !isObject(value) ||
    value.rules !== RULES ||
    !isOneOf(value.level, Object.keys(LEVELS)) ||
    !isOneOf(value.length, LENGTHS) ||
    !isOneOf(value.shape, SHAPES) ||
    !isOneOf(value.master, MASTERS) ||
    !(value.scenario === null || typeof value.scenario === "string")
  ) {
    return false;
  }

  const { grounds, entrance, treasure, throne } = value;
  const isTile = (cell: unknown): cell is number => isInt(cell, 0, TILES - 1);

  return (
    isInt(value.seed, 0, SEEDS - 1) &&
    Array.isArray(grounds) &&
    grounds.length === TILES &&
    grounds.every((ground): ground is Ground => isOneOf(ground, GROUNDS)) &&
    areFinds(value.finds, grounds) &&
    isTile(entrance) &&
    isTile(treasure) &&
    isTile(throne) &&
    new Set([entrance, treasure, throne]).size === 3 &&
    [entrance, treasure, throne].every((cell) => grounds[cell] === "floor") &&
    isOpen({ grounds, entrance, treasure, throne }) &&
    matchesScenario(value as unknown as DungeonPuzzle)
  );
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is DungeonAction {
  if (!isObject(value)) return false;

  if (isOneOf(value.type, ["open", "close", "step", "finish"])) return true;

  return (
    isInt(value.cell, 0, TILES - 1) &&
    (isOneOf(value.type, ["dig", "fill", "improve", "remove", "bolt", ...ROOM_ACTIONS]) ||
      (value.type === "build" && isOneOf(value.kind, BUILDINGS)))
  );
}

/** The mountain before the first change. */
export function start({
  rules,
  level,
  length,
  shape,
  master,
  finds,
  scenario,
  grounds,
  entrance,
  treasure,
  throne,
  seed,
}: DungeonPuzzle): DungeonState {
  return {
    rules,
    level,
    length,
    shape,
    master,
    finds,
    scenario,
    grounds,
    entrance,
    treasure,
    throne,
    seed,
    built: range(TILES).map(() => null),
    gold: scenarioOf({ scenario })?.gold ?? GOLD.start,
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
    bolts: boltsPerWave({ master, extraBolts: 0 }),
    extraBolts: 0,
    hasVoucher: false,
    acts: 0,
    works: 0,
    newWorks: 0,
  };
}

/**
 * Lost without the master or the treasure, won when every wave is beaten back. An endless round is
 * won only when it gets too long to be stored.
 */
export function outcome(state: DungeonState): Outcome | null {
  if (isLost(state)) return "lost";

  const isOver =
    state.length === "endless" ? state.acts >= MOST_ACTS : state.beaten === waveCount(state);

  return isOver ? "won" : null;
}

/** Points for what is left; in an endless round the waves beaten back. */
export const score = ({ length, beaten, chests, life }: DungeonState): number =>
  length === "endless" ? beaten : chests * SCORES.chest + life * SCORES.life;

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
  | "highest"
  | "forbidden"
  | "limit";

/** True for the entrance, the treasure and the throne, which stay as they are. */
const isSpecial = ({ entrance, treasure, throne }: DungeonPuzzle, cell: number): boolean =>
  [entrance, treasure, throne].includes(cell);

/** What is in the way of digging, filling, building or improving, or null when it can be done. */
export function obstacle(state: DungeonState, action: WorkAction): Obstacle | null {
  const { grounds, built, gold, master } = state;
  const { cell } = action;
  const ground = grounds[cell];
  const item = built[cell];

  if (isSpecial(state, cell)) return "special";

  if (action.type === "improve") {
    if (!item || isRoom(item.kind) || item.level === MAX_LEVEL) return "highest";

    if (fullHealth(item, master) > 0 && item.health === 0) return "fallen";

    return basePriceOf(master, item.kind) > gold ? "gold" : null;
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
      if (!isAllowed(state, action.kind)) return "forbidden";

      if (isFull(state)) return "limit";

      if (isInRock(action.kind)) {
        if (ground === "floor") return "needs-rock";

        if (!besides(cell).some((next) => grounds[next] === "floor")) return "unreachable";
      } else if (ground !== "floor") {
        return "needs-floor";
      }

      return priceOf(state, action.kind) > gold ? "gold" : null;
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
function work(state: DungeonState, action: WorkAction): DungeonState | null {
  const { grounds, built, gold, master } = state;
  const { cell } = action;
  const item = built[cell];

  if (action.type === "remove") {
    return item
      ? changed(state, { built: withItem(built, cell, null), gold: gold + refundOf(state, item) })
      : null;
  }

  if (obstacle(state, action)) return null;

  switch (action.type) {
    case "dig":
      return unearth(
        changed(state, {
          grounds: withGround(grounds, cell, "floor"),
          gold: gold - GOLD.dig + (grounds[cell] === "vein" ? GOLD.vein : 0),
        }),
        cell,
      );
    case "fill":
      return changed(state, {
        grounds: withGround(grounds, cell, "rock"),
        gold: gold - GOLD.fill,
      });
    case "build": {
      const { kind } = action;
      const health = fullHealth({ kind, level: 1 }, master);

      return changed(state, {
        built: withItem(built, cell, { kind, level: 1, health, readyAt: 0, held: 0 }),
        gold: gold - priceOf(state, kind),
        hasVoucher: false,
      });
    }
    case "improve": {
      if (!item) return null;

      const better = { ...item, level: item.level + 1 };
      // The new level brings its own health; old wounds stay.
      const health = item.health + fullHealth(better, master) - fullHealth(item, master);

      return changed(state, {
        built: withItem(built, cell, { ...better, health }),
        gold: gold - basePriceOf(master, item.kind),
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

/** Uses a prison or an altar. */
const ROOM_USES: Readonly<
  Record<RoomAction["type"], (state: DungeonState, cell: number) => DungeonState | null>
> = { ransom, trade, sacrifice };

/** What an action does while the round goes on; null when it is not possible. */
function act(state: DungeonState, action: DungeonAction): DungeonState | null {
  // Only what was done since time last ran can be taken back.
  const current = { ...state, newWorks: 0 };

  switch (action.type) {
    case "open":
      return state.isGateOpen ? null : { ...current, isGateOpen: true };
    case "close":
      return state.isGateOpen && canClose(state) ? { ...current, isGateOpen: false } : null;
    case "step":
      return isRunning(state) ? playStep(current) : null;
    case "finish":
      return isRunning(state) ? skip(current) : null;
    case "bolt":
      return strike(current, action.cell);
    case "ransom":
    case "trade":
    case "sacrifice":
      return ROOM_USES[action.type](current, action.cell);
    default:
      return work(state, action);
  }
}

/** Changes the dungeon, uses its rooms, moves the gate and lets time pass. */
export function apply(state: DungeonState, action: DungeonAction): DungeonState | null {
  const next = outcome(state) ? null : act(state, action);

  return next && { ...next, acts: state.acts + 1 };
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
