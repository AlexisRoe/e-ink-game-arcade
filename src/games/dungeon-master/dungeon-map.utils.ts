import { neighbours, ORTHOGONAL, range, withItem } from "@/utils/grid.utils";
import { MAP, ROOM_REACH, type Room, TILES } from "./dungeon.constants";
import type { DungeonPuzzle, DungeonState, Ground } from "./dungeon.types";

/** Distance of tiles from which there is no way. */
const NO_WAY = Number.POSITIVE_INFINITY;

/** Tiles between two tiles, counting a diagonal as one. */
export function reachBetween(a: number, b: number): number {
  const { cols } = MAP;

  return Math.max(
    Math.abs((a % cols) - (b % cols)),
    Math.abs(Math.floor(a / cols) - Math.floor(b / cols)),
  );
}

/** Existing tiles next to every tile, worked out once: ways are searched very often. */
const BESIDES: readonly (readonly number[])[] = range(TILES).map((cell) =>
  neighbours(MAP, cell, ORTHOGONAL),
);

/** Existing tiles next to a tile. */
export const besides = (cell: number): readonly number[] => BESIDES[cell] ?? [];

/**
 * Steps from every tile to `goal` over the floor. Nobody walks across the throne: unless it is the
 * goal itself, it counts as out of reach, so that nobody is sent to it from a side path.
 */
export function distancesTo(
  { grounds, throne }: Pick<DungeonPuzzle, "grounds" | "throne">,
  goal: number,
): number[] {
  const steps = new Array<number>(TILES).fill(NO_WAY);
  steps[goal] = 0;
  const queue = [goal];

  for (let cell = queue.shift(); cell !== undefined; cell = queue.shift()) {
    if (cell === throne && cell !== goal) continue;

    for (const next of besides(cell)) {
      if (grounds[next] !== "floor" || steps[next] !== NO_WAY) continue;

      steps[next] = (steps[cell] ?? 0) + 1;
      queue.push(next);
    }
  }

  if (goal !== throne) steps[throne] = NO_WAY;

  return steps;
}

/** The next tile on the shortest way, or null at the goal or without a way. */
export function nextTile(distances: readonly number[], cell: number): number | null {
  const here = distances[cell] ?? NO_WAY;

  return besides(cell).find((next) => (distances[next] ?? NO_WAY) < here) ?? null;
}

/** Tiles on the shortest way from `from`, without the first and with the last one. */
export function wayTo(distances: readonly number[], from: number): number[] {
  const way: number[] = [];

  for (let cell = nextTile(distances, from); cell !== null; cell = nextTile(distances, cell)) {
    way.push(cell);
  }

  return way;
}

/** Where everything is; the rest of a puzzle does not matter for the ways. */
type Places = Pick<DungeonPuzzle, "grounds" | "throne" | "treasure" | "entrance">;

/**
 * True when the treasure and the throne can be reached, as they must always be: from the entrance,
 * and from the tiles of the heroes inside.
 */
export function isOpen(puzzle: Places, inside: readonly number[] = []): boolean {
  return [puzzle.treasure, puzzle.throne].every((goal) => {
    const distances = distancesTo(puzzle, goal);

    return [puzzle.entrance, ...inside].every((cell) => Number.isFinite(distances[cell]));
  });
}

/** Steps from every tile to each gold chest, by the tile of the chest. */
export type DecoyWays = ReadonlyMap<number, readonly number[]>;

/** Works out the ways to all gold chests. */
export const decoyWays = (state: Places & Pick<DungeonState, "built">): DecoyWays =>
  new Map(
    state.built.flatMap((item, cell) =>
      item?.kind === "decoy" ? [[cell, distancesTo(state, cell)] as const] : [],
    ),
  );

/** Tile of the closest gold chest that is still there and can be reached from `from`, or null. */
export function nearestDecoy(
  ways: DecoyWays,
  built: DungeonState["built"],
  from: number,
): number | null {
  let nearest: number | null = null;
  let fewest = NO_WAY;

  for (const [cell, distances] of ways) {
    const steps = distances[from] ?? NO_WAY;

    if (built[cell]?.kind === "decoy" && steps < fewest) {
      nearest = cell;
      fewest = steps;
    }
  }

  return nearest;
}

/**
 * Tiles the heroes walk on: from one gold chest to the next, then to the treasure and the throne.
 * A paladin ignores the chests; `hasPaladin` adds its way.
 */
export function heroWay(state: Places & Pick<DungeonState, "built">, hasPaladin = false): number[] {
  const { entrance, treasure, throne } = state;
  const ways = decoyWays(state);
  const way: number[] = [];
  let { built } = state;
  let from = entrance;

  for (
    let decoy = nearestDecoy(ways, built, from);
    decoy !== null;
    decoy = nearestDecoy(ways, built, from)
  ) {
    const part = wayTo(ways.get(decoy) ?? [], from);
    way.push(...part);
    // They stop in front of the chest.
    from = part.at(-2) ?? from;
    built = withItem(built, decoy, null);
  }

  return [
    ...new Set([
      ...way,
      ...[treasure, throne].flatMap((goal) => wayTo(distancesTo(state, goal), from)),
      ...(hasPaladin ? wayTo(distancesTo(state, throne), entrance) : []),
    ]),
  ];
}

/** True when a room of this kind is close enough to help a minion on `cell`. */
export const hasRoom = ({ built }: Pick<DungeonState, "built">, cell: number, room: Room) =>
  built.some((item, at) => item?.kind === room && reachBetween(at, cell) <= ROOM_REACH);

/** True when a hero or a skeleton stands on a tile. */
export const isTaken = (
  { heroes, skeletons }: Pick<DungeonState, "heroes" | "skeletons">,
  cell: number,
): boolean => [...heroes, ...skeletons].some(({ at }) => at === cell);

/** Copy of the grounds with one tile changed. */
export function withGround(grounds: readonly Ground[], cell: number, ground: Ground): Ground[] {
  return grounds.map((old, at) => (at === cell ? ground : old));
}
