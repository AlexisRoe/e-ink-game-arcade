import type { Outcome } from "@/arcade/game.types";
import { isIndexList, isInt, isObject, isOneOf } from "@/storage/guards.utils";
import {
  cellCount,
  type GridSize,
  neighbours,
  ORTHOGONAL,
  stepFrom,
  withItem,
} from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";

/** Names of the sea sizes. */
export const SEA_IDS = ["small", "medium", "large"] as const;

/** Name of a sea size. */
export type SeaId = (typeof SEA_IDS)[number];

/** Size and number of islands per sea. */
export const SEAS: Readonly<Record<SeaId, GridSize & { readonly islands: number }>> = {
  small: { cols: 9, rows: 7, islands: 9 },
  medium: { cols: 11, rows: 8, islands: 15 },
  large: { cols: 14, rows: 9, islands: 23 },
};

/** Most bridges between two islands. */
export const MAX_BRIDGES = 2;

/** Most bridges of one island. */
const MAX_NEED = MAX_BRIDGES * ORTHOGONAL.length;

/** Random tries to place an island before starting over. */
const TRIES = 600;

/** Extra links are added to one in this many pairs, so there are some rings. */
const RING_CHANCE = 3;

/** The islands of a round. */
export interface BridgesPuzzle {
  /** Size of the sea. */
  readonly sea: SeaId;
  /** Cell of every island. */
  readonly cells: readonly number[];
  /** Number of bridges every island needs. */
  readonly needs: readonly number[];
}

/** Two islands that see each other. */
export interface Link {
  /** Index of the first island. */
  readonly a: number;
  /** Index of the second island. */
  readonly b: number;
  /** Cells of water between them. */
  readonly water: readonly number[];
}

/** Position of a round. */
export interface BridgesState extends BridgesPuzzle {
  /** Pairs of islands that can be linked. */
  readonly links: readonly Link[];
  /** Number of bridges per link. */
  readonly counts: readonly number[];
  /** Changes made. */
  readonly moves: number;
}

/** All pairs of islands that see each other in a row or column. */
export function findLinks(size: GridSize, cells: readonly number[]): Link[] {
  // Looking right and down is enough to find every pair once.
  const forward = ORTHOGONAL.filter(([dx, dy]) => dx > 0 || dy > 0);

  return cells.flatMap((from, a) =>
    forward.flatMap((step) => {
      const water: number[] = [];
      let cell = stepFrom(size, from, step);

      while (cell !== null && !cells.includes(cell)) {
        water.push(cell);
        cell = stepFrom(size, cell, step);
      }

      return cell === null ? [] : [{ a, b: cells.indexOf(cell), water }];
    }),
  );
}

/** True when a bridge on `link` would cross an existing one. */
export function isBlocked(links: readonly Link[], counts: readonly number[], link: Link): boolean {
  return links.some(
    (other, index) =>
      other !== link &&
      (counts[index] ?? 0) > 0 &&
      other.water.some((cell) => link.water.includes(cell)),
  );
}

/** Bridges at every island. */
export function bridgesPerIsland(
  islands: number,
  links: readonly Link[],
  counts: readonly number[],
): number[] {
  const sums = new Array<number>(islands).fill(0);

  for (const [index, { a, b }] of links.entries()) {
    const count = counts[index] ?? 0;
    sums[a] = (sums[a] ?? 0) + count;
    sums[b] = (sums[b] ?? 0) + count;
  }

  return sums;
}

/** Grows islands from a first one, each linked to an earlier one. Null when it got stuck. */
function growIslands(sea: SeaId, randomInt: RandomInt) {
  const size = SEAS[sea];
  const cells = [randomInt(cellCount(size))];
  const bridges: { from: number; to: number }[] = [];
  const water = new Set<number>();

  for (let tries = 0; tries < TRIES && cells.length < size.islands; tries++) {
    const from = cells[randomInt(cells.length)] as number;
    const step = ORTHOGONAL[randomInt(ORTHOGONAL.length)] as (typeof ORTHOGONAL)[number];
    const path: number[] = [];
    let cell = stepFrom(size, from, step);

    // At least one cell of water, and up to three more.
    for (let left = 1 + randomInt(4); left > 0 && cell !== null; left--) {
      path.push(cell);
      cell = stepFrom(size, cell, step);
    }

    const isFree = (at: number) => !water.has(at) && !cells.includes(at);

    if (cell === null || !isFree(cell) || !path.every(isFree)) continue;

    if (neighbours(size, cell, ORTHOGONAL).some((next) => cells.includes(next))) continue;

    cells.push(cell);
    bridges.push({ from, to: cell });

    for (const at of path) water.add(at);
  }

  return cells.length === size.islands ? { cells, bridges } : null;
}

/** Builds a finished network and keeps only its islands. `solution` holds the bridges per link. */
export function create(
  sea: SeaId,
  randomInt: RandomInt,
): { puzzle: BridgesPuzzle; solution: number[] } {
  let grown = growIslands(sea, randomInt);

  while (!grown) grown = growIslands(sea, randomInt);

  const { bridges } = grown;
  const cells = grown.cells.toSorted((a, b) => a - b);
  const links = findLinks(SEAS[sea], cells);
  const solution = links.map(({ a, b }) => {
    const ends = [cells[a], cells[b]];
    const isLinked = bridges.some(({ from, to }) => ends.includes(from) && ends.includes(to));

    return isLinked ? 1 + randomInt(MAX_BRIDGES) : 0;
  });

  for (const [index, link] of links.entries()) {
    if (
      solution[index] === 0 &&
      randomInt(RING_CHANCE) === 0 &&
      !isBlocked(links, solution, link)
    ) {
      solution[index] = 1 + randomInt(MAX_BRIDGES);
    }
  }

  return {
    puzzle: { sea, cells, needs: bridgesPerIsland(cells.length, links, solution) },
    solution,
  };
}

/** True for stored islands. */
export function isPuzzle(value: unknown): value is BridgesPuzzle {
  return (
    isObject(value) &&
    isOneOf(value.sea, SEA_IDS) &&
    isIndexList(value.cells, cellCount(SEAS[value.sea])) &&
    value.cells.length === SEAS[value.sea].islands &&
    Array.isArray(value.needs) &&
    value.needs.length === value.cells.length &&
    value.needs.every((need) => isInt(need, 1, MAX_NEED))
  );
}

/** Islands without bridges. */
export function start({ sea, cells, needs }: BridgesPuzzle): BridgesState {
  const links = findLinks(SEAS[sea], cells);

  return { sea, cells, needs, links, counts: links.map(() => 0), moves: 0 };
}

/** True when bridges lead from any island to every other one. */
export function isConnected({ cells, links, counts }: BridgesState): boolean {
  const reached = new Set([0]);
  let before = 0;

  while (reached.size > before) {
    before = reached.size;

    for (const [index, { a, b }] of links.entries()) {
      if (counts[index] && (reached.has(a) || reached.has(b))) reached.add(a).add(b);
    }
  }

  return reached.size === cells.length;
}

/** Won when every number fits and all islands are connected. */
export function outcome(state: BridgesState): Outcome | null {
  const sums = bridgesPerIsland(state.cells.length, state.links, state.counts);

  return state.needs.every((need, index) => need === sums[index]) && isConnected(state)
    ? "won"
    : null;
}

/** Changes the bridges of link `index`: none, one, two and none again. */
export function apply(state: BridgesState, index: number): BridgesState | null {
  const { links, counts } = state;
  const link = links[index];
  const count = counts[index];

  if (!link || count === undefined || outcome(state)) return null;

  if (count === 0 && isBlocked(links, counts, link)) return null;

  return {
    ...state,
    counts: withItem(counts, index, (count + 1) % (MAX_BRIDGES + 1)),
    moves: state.moves + 1,
  };
}
