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
  type HeroKind,
  LEVELS,
  LIFE,
  MAX_LEVEL,
  RAIDS,
  ROOMS,
  type Room,
  SCORES,
  TILES,
} from "./dungeon.constants";
import type { Built, DungeonAction, DungeonPuzzle, DungeonState, Ground } from "./dungeon.types";
import { besides, isOpen, withGround } from "./dungeon-map.utils";
import { fullHealth, isMinion, isRobbed, playStep, strike } from "./dungeon-raid.utils";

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

  if (isOneOf(value.type, ["open", "step", "finish"])) return true;

  return (
    isInt(value.cell, 0, TILES - 1) &&
    (isOneOf(value.type, ["dig", "fill", "improve", "remove", "bolt"]) ||
      (value.type === "build" && isOneOf(value.kind, BUILDINGS)))
  );
}

/** The mountain before the first change. */
export function start({ level, grounds, entrance, treasure, throne }: DungeonPuzzle): DungeonState {
  return {
    level,
    grounds,
    entrance,
    treasure,
    throne,
    built: range(TILES).map(() => null),
    gold: GOLD.start,
    chests: CHESTS,
    life: LIFE,
    raid: 0,
    isRaided: false,
    heroes: [],
    queue: [],
    step: 0,
    bolts: BOLTS.perRaid,
    works: 0,
    newWorks: 0,
  };
}

/** Lost without the master or the treasure, won when every raid is beaten back. */
export function outcome(state: DungeonState): Outcome | null {
  if (state.life === 0 || isRobbed(state)) return "lost";

  return state.raid === RAIDS.length ? "won" : null;
}

/** Points for what is left. */
export const score = ({ chests, life }: DungeonState): number =>
  chests * SCORES.chest + life * SCORES.life;

/** True for a room. */
export const isRoom = (kind: Building): kind is Room => isOneOf(kind, ROOMS);

/** True for buildings that are set into the rock instead of on the floor. */
export const isInRock = (kind: Building): boolean => isRoom(kind) || kind === "crossbow";

/** Gold paid back for a removed building. */
export const refundOf = ({ kind, level }: Pick<Built, "kind" | "level">): number =>
  Math.floor(COSTS[kind] * level * REFUND);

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

    return COSTS[item.kind] > gold ? "gold" : null;
  }

  if (item) return "taken";

  if (ground === "granite") return "granite";

  switch (action.type) {
    case "dig":
      if (ground === "floor") return "needs-rock";

      if (!besides(cell).some((next) => grounds[next] === "floor")) return "unreachable";

      return GOLD.dig > gold ? "gold" : null;
    case "fill":
      if (ground !== "floor") return "needs-floor";

      if (!isOpen({ ...state, grounds: withGround(grounds, cell, "rock") })) return "closes-way";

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

/** Changes the dungeon between the raids; null when it is not possible. */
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
        built: withItem(built, cell, { kind, level: 1, health }),
        gold: gold - COSTS[kind],
      });
    }
    case "improve": {
      if (!item) return null;

      const better = { ...item, level: item.level + 1 };
      // The new level brings its own health; old wounds stay.
      const health = item.health + fullHealth(better) - fullHealth(item);

      return changed(state, {
        built: withItem(built, cell, { ...better, health: isMinion(item.kind) ? health : 0 }),
        gold: gold - COSTS[item.kind],
      });
    }
  }
}

/** Changes the dungeon between the raids, and lets a raid run. */
export function apply(state: DungeonState, action: DungeonAction): DungeonState | null {
  if (outcome(state)) return null;

  switch (action.type) {
    case "open":
      return state.isRaided
        ? null
        : {
            ...state,
            isRaided: true,
            queue: (RAIDS[state.raid] ?? []).flatMap(([kind, count]) =>
              new Array<HeroKind>(count).fill(kind),
            ),
            step: 0,
            bolts: BOLTS.perRaid,
            newWorks: 0,
          };
    case "step":
      return state.isRaided ? playStep(state) : null;
    case "finish": {
      if (!state.isRaided) return null;

      let next = playStep(state);

      while (next.isRaided) next = playStep(next);

      return next;
    }
    case "bolt":
      return state.isRaided ? strike(state, action.cell) : null;
    default:
      return state.isRaided ? null : work(state, action);
  }
}
