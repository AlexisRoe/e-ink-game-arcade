import { neighbours, ORTHOGONAL, range } from "@/utils/grid.utils";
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

/** Existing tiles next to a tile. */
export const besides = (cell: number): number[] => neighbours(MAP, cell, ORTHOGONAL);

/** Steps from every tile to `goal` over the floor. Nobody walks across the throne. */
export function distancesTo(
  { grounds, throne }: Pick<DungeonPuzzle, "grounds" | "throne">,
  goal: number,
): number[] {
  const steps = range(TILES).map(() => NO_WAY);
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

/** True when heroes can reach the treasure and the throne, as they must always be able to. */
export function isOpen(
  puzzle: Pick<DungeonPuzzle, "grounds" | "throne" | "treasure" | "entrance">,
): boolean {
  return [puzzle.treasure, puzzle.throne].every((goal) =>
    Number.isFinite(distancesTo(puzzle, goal)[puzzle.entrance]),
  );
}

/** Tiles the heroes walk on: to the treasure, and to the throne. */
export function heroWay(state: DungeonPuzzle): number[] {
  const { entrance, treasure, throne } = state;

  return [
    ...new Set([treasure, throne].flatMap((goal) => wayTo(distancesTo(state, goal), entrance))),
  ];
}

/** True when a room of this kind is close enough to help a minion on `cell`. */
export const hasRoom = ({ built }: Pick<DungeonState, "built">, cell: number, room: Room) =>
  built.some((item, at) => item?.kind === room && reachBetween(at, cell) <= ROOM_REACH);

/** Copy of the grounds with one tile changed. */
export function withGround(grounds: readonly Ground[], cell: number, ground: Ground): Ground[] {
  return grounds.map((old, at) => (at === cell ? ground : old));
}
