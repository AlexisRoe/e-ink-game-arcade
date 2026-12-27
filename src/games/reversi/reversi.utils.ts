import type { Outcome } from "@/arcade/game.types";
import { isObject, isOneOf } from "@/storage/guards.utils";
import { ALL_AROUND, range, stepFrom } from "@/utils/grid.utils";

/** Cells per row and column, as offered in the options. */
export const SIZES = [8, 6] as const;

/** Who plays against the person: the tablet at three strengths, or a second person. */
export const LEVELS = ["easy", "medium", "hard", "friend"] as const;

/** Strength of the tablet, or "friend" for two people. */
export type Level = (typeof LEVELS)[number];

/** What wins: having most or fewest discs at the end. */
export const GOALS = ["most", "fewest"] as const;

/** What wins. */
export type Goal = (typeof GOALS)[number];

/** Black, which always starts, is 1 and white is 2. */
export type Side = 1 | 2;

/** An empty cell is 0. */
export type Cell = 0 | Side;

/** What is fixed at the start of a round. */
export interface ReversiPuzzle {
  /** Cells per row and column. */
  readonly size: number;
  /** Opponent. */
  readonly level: Level;
  /** What wins. */
  readonly goal: Goal;
  /** Colour of the person; between two people that is the first one. */
  readonly human: Side;
}

/** The last move, to show what happened. */
export interface LastMove {
  /** Who played. */
  readonly side: Side;
  /** Where the new disc is. */
  readonly cell: number;
  /** Discs that were turned over. */
  readonly turned: readonly number[];
  /** The other side cannot move, so the same side plays again. */
  readonly isPass: boolean;
}

/** Position of a round. */
export interface ReversiState extends ReversiPuzzle {
  /** Discs row by row. */
  readonly cells: readonly Cell[];
  /** Who plays, or null at the end. */
  readonly turn: Side | null;
  /** The last move, or null at the start. */
  readonly last: LastMove | null;
  /** Moves of the person; between two people of both. */
  readonly moves: number;
}

/** The other colour. */
export const other = (side: Side): Side => (side === 1 ? 2 : 1);

/** Per cell the cells in each of the eight directions, from near to far. */
function createRays(size: number): readonly (readonly (readonly number[])[])[] {
  return range(size * size).map((cell) =>
    ALL_AROUND.map((step) => {
      const ray: number[] = [];
      let next = stepFrom({ cols: size, rows: size }, cell, step);

      while (next !== null) {
        ray.push(next);
        next = stepFrom({ cols: size, rows: size }, next, step);
      }

      return ray;
    }).filter((ray) => ray.length > 1),
  );
}

/** Rays per board size, worked out once. */
const RAYS = new Map(
  SIZES.map((size): [number, ReturnType<typeof createRays>] => [size, createRays(size)]),
);

/** Discs that turn over when `side` plays on `cell`; none means the move is illegal. */
export function turnedBy(size: number, cells: readonly Cell[], cell: number, side: Side): number[] {
  if (cells[cell] !== 0) return [];

  const turned: number[] = [];

  for (const ray of RAYS.get(size)?.[cell] ?? []) {
    let end = 0;

    while (end < ray.length && cells[ray[end] as number] === other(side)) end++;

    if (end > 0 && end < ray.length && cells[ray[end] as number] === side) {
      for (let index = 0; index < end; index++) turned.push(ray[index] as number);
    }
  }

  return turned;
}

/** Cells on which `side` can play. */
export const legalCells = (size: number, cells: readonly Cell[], side: Side): number[] =>
  range(cells.length).filter((cell) => turnedBy(size, cells, cell, side).length > 0);

/** Board after a move. */
export function played(
  cells: readonly Cell[],
  cell: number,
  turned: readonly number[],
  side: Side,
): Cell[] {
  const next = [...cells];

  for (const changed of [cell, ...turned]) next[changed] = side;

  return next;
}

/** Number of discs of a colour. */
export const countOf = (cells: readonly Cell[], side: Side): number =>
  cells.filter((disc) => disc === side).length;

/** True for a stored puzzle. */
export function isPuzzle(value: unknown): value is ReversiPuzzle {
  return (
    isObject(value) &&
    isOneOf(value.size, SIZES) &&
    isOneOf(value.level, LEVELS) &&
    isOneOf(value.goal, GOALS) &&
    isOneOf(value.human, [1, 2])
  );
}

/** Four discs in the middle, two of each colour. */
export function start(puzzle: ReversiPuzzle): ReversiState {
  const { size } = puzzle;
  const cells = new Array<Cell>(size * size).fill(0);
  const middle = (size / 2 - 1) * (size + 1);
  cells[middle] = 2;
  cells[middle + 1] = 1;
  cells[middle + size] = 1;
  cells[middle + size + 1] = 2;

  return { ...puzzle, cells, turn: 1, last: null, moves: 0 };
}

/** Plays on `cell` and works out who is next. */
export function apply(state: ReversiState, cell: number): ReversiState | null {
  const { size, cells, turn, level, human } = state;

  if (turn === null) return null;

  const turned = turnedBy(size, cells, cell, turn);

  if (turned.length === 0) return null;

  const next = played(cells, cell, turned, turn);
  const canMove = (side: Side) => legalCells(size, next, side).length > 0;
  const nextTurn = [other(turn), turn].find(canMove) ?? null;

  return {
    ...state,
    cells: next,
    turn: nextTurn,
    last: { side: turn, cell, turned, isPass: nextTurn === turn },
    moves: state.moves + (level === "friend" || turn === human ? 1 : 0),
  };
}

/** The winning colour, 0 for a draw, or null while the game goes on. */
export function winner({ cells, turn, goal }: ReversiState): Cell | null {
  if (turn !== null) return null;

  const lead = countOf(cells, 1) - countOf(cells, 2);

  if (lead === 0) return 0;

  return lead > 0 === (goal === "most") ? 1 : 2;
}

/** Result from the view of the person, or of black between two people. */
export function outcome(state: ReversiState): Outcome | null {
  const best = winner(state);

  if (best === null) return null;

  if (best === 0) return "draw";

  return best === state.human ? "won" : "lost";
}
