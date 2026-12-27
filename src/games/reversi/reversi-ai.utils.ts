import type { RandomInt } from "@/utils/random.utils";
import {
  type Cell,
  countOf,
  legalCells,
  other,
  played,
  type ReversiState,
  type Side,
  turnedBy,
} from "./reversi.utils";

/** Moves looked ahead per strength. */
const DEPTH = { easy: 0, medium: 2, hard: 4 } as const;

/** From this many empty cells on, the hard tablet looks ahead to the end. */
const ENDGAME = 8;

/** Most positions looked at per move, so that a slow tablet answers in time. */
const MAX_NODES = 12_000;

/** Value of a disc at the end of the game; more than any value of a position. */
const FINAL_DISC = 1000;

/** Value of being able to play on one more cell. */
const MOBILITY = 6;

/** Value of a cell: corners are safe for ever, the cells beside them give them away. */
const VALUE = { corner: 100, diagonal: -45, beside: -20, edge: 8, inner: 1 } as const;

/** Value of `cell` on a board of `size`, while the corners are empty. */
function cellValue(size: number, cell: number): number {
  const fromEdge = (position: number) => Math.min(position, size - 1 - position);
  const [near = 0, far = 0] = [fromEdge(cell % size), fromEdge(Math.floor(cell / size))].sort(
    (a, b) => a - b,
  );

  if (far === 0) return VALUE.corner;

  if (near === 1 && far === 1) return VALUE.diagonal;

  if (near === 0) return far === 1 ? VALUE.beside : VALUE.edge;

  return VALUE.inner;
}

/** Corner next to `cell`, whose value matters only while it is empty. */
function cornerOf(size: number, cell: number): number {
  const toEnd = (position: number) => (position < size / 2 ? 0 : size - 1);

  return toEnd(Math.floor(cell / size)) * size + toEnd(cell % size);
}

/** Value of a position for `side`, for the player who wants most discs. */
function evaluate(size: number, cells: readonly Cell[], side: Side): number {
  let value = 0;

  for (const [cell, disc] of cells.entries()) {
    if (disc === 0) continue;

    const own = cellValue(size, cell);
    const worth = own < 0 && cells[cornerOf(size, cell)] !== 0 ? VALUE.edge : own;
    value += disc === side ? worth : -worth;
  }

  const mobility =
    legalCells(size, cells, side).length - legalCells(size, cells, other(side)).length;

  return value + MOBILITY * mobility;
}

/** Search with a limited number of positions. */
interface Search {
  /** Cells per row. */
  readonly size: number;
  /** 1 when most discs win, −1 when fewest do. */
  readonly sign: 1 | -1;
  /** Positions that may still be looked at. */
  nodes: number;
}

/** Value of a position for `side`, who is to move (alpha-beta). */
function lookAhead(
  search: Search,
  cells: readonly Cell[],
  side: Side,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const { size, sign } = search;
  search.nodes--;
  const moves = legalCells(size, cells, side);

  if (moves.length === 0) {
    if (legalCells(size, cells, other(side)).length === 0) {
      return sign * FINAL_DISC * (countOf(cells, side) - countOf(cells, other(side)));
    }

    return -lookAhead(search, cells, other(side), depth, -beta, -alpha);
  }

  if (depth <= 0 || search.nodes <= 0) return sign * evaluate(size, cells, side);

  let best = alpha;

  for (const cell of moves.toSorted((a, b) => sign * (cellValue(size, b) - cellValue(size, a)))) {
    const next = played(cells, cell, turnedBy(size, cells, cell, side), side);
    best = Math.max(best, -lookAhead(search, next, other(side), depth - 1, -beta, -best));

    if (best >= beta) break;
  }

  return best;
}

/** Values of all moves for the player whose turn it is. */
export function rateMoves(state: ReversiState): { cell: number; value: number }[] {
  const { size, cells, turn, goal, level } = state;

  if (turn === null || level === "friend") return [];

  const moves = legalCells(size, cells, turn);
  const sign = goal === "most" ? 1 : -1;

  if (level === "easy") {
    // Takes what looks good now: the most discs, or the fewest.
    return moves.map((cell) => ({
      cell,
      value: sign * turnedBy(size, cells, cell, turn).length,
    }));
  }

  const discs = countOf(cells, 1) + countOf(cells, 2);
  const isEndgame = level === "hard" && cells.length - discs <= ENDGAME;
  const depth = isEndgame ? ENDGAME : DEPTH[level];

  return moves.map((cell) => {
    const search: Search = { size, sign, nodes: Math.ceil(MAX_NODES / moves.length) };
    const next = played(cells, cell, turnedBy(size, cells, cell, turn), turn);

    return {
      cell,
      value: -lookAhead(search, next, other(turn), depth - 1, -Infinity, Infinity),
    };
  });
}

/** The tablet's move, or null when it is not its turn. Equally good moves are drawn. */
export function respond(state: ReversiState, randomInt: RandomInt): number | null {
  if (state.level === "friend" || state.turn === null || state.turn === state.human) return null;

  const rated = rateMoves(state);
  const best = Math.max(...rated.map(({ value }) => value));
  const good = rated.filter(({ value }) => value === best);

  return good[randomInt(good.length)]?.cell ?? null;
}
