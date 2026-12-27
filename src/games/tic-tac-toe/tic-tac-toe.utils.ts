import type { Outcome } from "@/arcade/game.types";
import { isObject, isOneOf } from "@/storage/guards.utils";
import { range, withItem } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";

/** Cells per row and column. */
export const SIZE = 3;

/** Who O is: the app at three strengths, or a second person. */
export const LEVELS = ["easy", "medium", "perfect", "friend"] as const;

/** Strength of the app, or "friend" for two people. */
export type Level = (typeof LEVELS)[number];

/** The two players. The person, or the first of two, is X. */
export type Player = "X" | "O";

/** What is fixed at the start of a round. */
export interface TicTacToePuzzle {
  /** Who O is. */
  readonly level: Level;
  /** Who starts. */
  readonly first: Player;
}

/** Position of a round. */
export interface TicTacToeState extends TicTacToePuzzle {
  /** Marks row by row. */
  readonly cells: readonly (Player | null)[];
  /** Whose turn it is. */
  readonly turn: Player;
}

/** Every row of three. */
export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

/** The other player. */
const other = (player: Player): Player => (player === "X" ? "O" : "X");

/** True for a stored puzzle. */
export function isPuzzle(value: unknown): value is TicTacToePuzzle {
  return isObject(value) && isOneOf(value.level, LEVELS) && isOneOf(value.first, ["X", "O"]);
}

/** Empty board. */
export function start({ level, first }: TicTacToePuzzle): TicTacToeState {
  return { level, first, turn: first, cells: range(SIZE * SIZE).map(() => null) };
}

/** The completed row of three, or null. */
export function winningLine(cells: TicTacToeState["cells"]): readonly number[] | null {
  return (
    LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) ?? null
  );
}

/** The player with three in a row, or null. */
export function winner({ cells }: Pick<TicTacToeState, "cells">): Player | null {
  const line = winningLine(cells);

  return line ? (cells[line[0] as number] ?? null) : null;
}

/** Empty cells. */
const freeCells = (cells: TicTacToeState["cells"]): number[] =>
  cells.flatMap((mark, cell) => (mark ? [] : [cell]));

/** Result from the view of X. */
export function outcome(state: TicTacToeState): Outcome | null {
  const best = winner(state);

  if (best) return best === "X" ? "won" : "lost";

  return freeCells(state.cells).length === 0 ? "draw" : null;
}

/** Puts the mark of the current player into `cell`. */
export function apply(state: TicTacToeState, cell: number): TicTacToeState | null {
  if (state.cells[cell] !== null || winner(state)) return null;

  return { ...state, cells: withItem(state.cells, cell, state.turn), turn: other(state.turn) };
}

/** Value of a position for the player to move, when both play perfectly: 1, 0 or −1. */
function positionValue(state: TicTacToeState): number {
  if (winner(state)) return -1;

  const values = freeCells(state.cells).map(
    (cell) => -positionValue(apply(state, cell) as TicTacToeState),
  );

  return values.length ? Math.max(...values) : 0;
}

/** Cells from which `player` would complete a row. */
function winningCells(state: TicTacToeState, player: Player): number[] {
  return freeCells(state.cells).filter(
    (cell) => winner({ cells: withItem(state.cells, cell, player) }) === player,
  );
}

/** Cells the app considers equally good at the level of this round. */
export function goodCells(state: TicTacToeState): number[] {
  const free = freeCells(state.cells);

  if (state.level === "easy") return free;

  if (state.level === "medium") {
    const wins = winningCells(state, state.turn);
    const blocks = winningCells(state, other(state.turn));

    return [wins, blocks, free].find((cells) => cells.length > 0) ?? [];
  }

  const values = free.map((cell) => -positionValue(apply(state, cell) as TicTacToeState));
  const best = Math.max(...values);

  return free.filter((_, index) => values[index] === best);
}

/** The app's move as O, or null when it is not its turn. */
export function respond(state: TicTacToeState, randomInt: RandomInt): number | null {
  if (state.level === "friend" || state.turn === "X" || outcome(state)) return null;

  const cells = goodCells(state);

  return cells[randomInt(cells.length)] ?? null;
}
