import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { DIAGONAL, ORTHOGONAL, range, stepFrom, withItem } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";

/** Cells per row and column. */
export const SIZE = 5;

/** Cells of the board. */
export const CELLS = SIZE * SIZE;

/** Board as a grid. */
const GRID = { cols: SIZE, rows: SIZE };

/** Every kind of chess piece. */
export const PIECES = ["king", "queen", "rook", "bishop", "knight", "pawn"] as const;

/** Kind of a chess piece. */
export type Piece = (typeof PIECES)[number];

/** Pieces at the start, as offered in the options. */
export const PIECE_COUNTS = [5, 7, 9, 11] as const;

/** Layout of the pieces. */
export interface TurncoatPuzzle {
  /** Piece per cell. */
  readonly cells: readonly (Piece | null)[];
}

/** Captures the piece on `to` with the one on `from`. */
export interface Capture {
  /** Cell of the capturing piece. */
  readonly from: number;
  /** Cell of the captured piece. */
  readonly to: number;
}

/** Position of a round. */
export interface TurncoatState extends TurncoatPuzzle {
  /** Captures made. */
  readonly captures: number;
}

/** Steps a piece can take, and whether it keeps going in that direction. */
const MOVES: Readonly<
  Record<
    Piece,
    { readonly steps: readonly (readonly [number, number])[]; readonly slides: boolean }
  >
> = {
  king: { steps: [...ORTHOGONAL, ...DIAGONAL], slides: false },
  queen: { steps: [...ORTHOGONAL, ...DIAGONAL], slides: true },
  rook: { steps: ORTHOGONAL, slides: true },
  bishop: { steps: DIAGONAL, slides: true },
  knight: {
    steps: [
      [1, -2],
      [2, -1],
      [2, 1],
      [1, 2],
      [-1, 2],
      [-2, 1],
      [-2, -1],
      [-1, -2],
    ],
    slides: false,
  },
  pawn: {
    steps: [
      [-1, -1],
      [1, -1],
    ],
    slides: false,
  },
};

/** Cells with a piece that `piece` standing on `from` can capture. */
function reach(cells: TurncoatPuzzle["cells"], piece: Piece, from: number): number[] {
  const { steps, slides } = MOVES[piece];

  return steps.flatMap((step) => {
    let cell = stepFrom(GRID, from, step);

    while (slides && cell !== null && !cells[cell]) cell = stepFrom(GRID, cell, step);

    return cell !== null && cells[cell] ? [cell] : [];
  });
}

/** Cells the piece on `from` can capture; none when the cell is empty. */
export function targetsOf({ cells }: TurncoatPuzzle, from: number): number[] {
  const piece = cells[from];

  return piece ? reach(cells, piece, from) : [];
}

/** Pieces on the board. */
export const pieceCount = ({ cells }: TurncoatPuzzle): number => cells.filter(Boolean).length;

/** No piece can capture another one, but more than one is left. */
export const isStuck = (state: TurncoatPuzzle): boolean =>
  pieceCount(state) > 1 && range(CELLS).every((cell) => targetsOf(state, cell).length === 0);

/** Picks one of `items`, or undefined when there are none. */
const pickOne = <T>(items: readonly T[], randomInt: RandomInt): T | undefined =>
  items.length ? items[randomInt(items.length)] : undefined;

/**
 * Builds a layout backward from its last piece. Taking a capture back leaves the captured
 * piece where it is, because the capturing one had become the same, and puts any piece
 * that could have captured it on an empty cell. The captures in playing order solve it.
 */
export function create(
  count: number,
  randomInt: RandomInt,
): { puzzle: TurncoatPuzzle; solution: Capture[] } {
  let cells: (Piece | null)[] = range(CELLS).map(() => null);
  cells[randomInt(CELLS)] = pickOne(PIECES, randomInt) ?? "king";
  const solution: Capture[] = [];

  while (solution.length < count - 1) {
    const piece = pickOne(PIECES, randomInt) ?? "king";
    const options = range(CELLS)
      .filter((from) => !cells[from])
      .flatMap((from) => reach(cells, piece, from).map((to) => ({ from, to })));
    const capture = pickOne(options, randomInt);

    if (!capture) continue;

    cells = withItem(cells, capture.from, piece);
    solution.unshift(capture);
  }

  return { puzzle: { cells }, solution };
}

/** True for a stored layout. */
export function isPuzzle(value: unknown): value is TurncoatPuzzle {
  return (
    isObject(value) &&
    Array.isArray(value.cells) &&
    value.cells.length === CELLS &&
    value.cells.every((piece) => piece === null || isOneOf(piece, PIECES)) &&
    value.cells.filter(Boolean).length > 1
  );
}

/** True for a well-formed capture. */
export const isAction = (value: unknown): value is Capture =>
  isObject(value) && isInt(value.from, 0, CELLS - 1) && isInt(value.to, 0, CELLS - 1);

/** Layout before the first capture. */
export const start = ({ cells }: TurncoatPuzzle): TurncoatState => ({ cells, captures: 0 });

/** Captures: the piece moves and becomes what it captured. */
export function apply(state: TurncoatState, { from, to }: Capture): TurncoatState | null {
  if (!targetsOf(state, from).includes(to)) return null;

  return { cells: withItem(state.cells, from, null), captures: state.captures + 1 };
}

/** Won with one piece left. Without captures left the round goes on, because of undo. */
export const outcome = (state: TurncoatState): Outcome | null =>
  pieceCount(state) === 1 ? "won" : null;
