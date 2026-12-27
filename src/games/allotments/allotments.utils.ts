import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { cellCount, type GridSize, range } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** A field and the size of its largest plot. */
interface FieldSetup extends GridSize {
  /** Most cells of a plot. */
  readonly largest: number;
}

/** All fields. */
export const FIELDS = {
  small: { cols: 6, rows: 6, largest: 6 },
  medium: { cols: 8, rows: 8, largest: 9 },
  large: { cols: 10, rows: 10, largest: 12 },
  wide: { cols: 12, rows: 8, largest: 12 },
} as const satisfies Record<string, FieldSetup>;

/** Name of a field. */
export type FieldName = keyof typeof FIELDS;

/** Fewest cells of a plot. */
const SMALLEST = 2;

/** One of this many numbers is hidden in that variant. */
const HIDDEN_SHARE = 3;

/** A rectangle of cells, both ends included. */
export interface Plot {
  /** First column. */
  readonly left: number;
  /** First row. */
  readonly top: number;
  /** Last column. */
  readonly right: number;
  /** Last row. */
  readonly bottom: number;
}

/** A number on the field. */
export interface Clue {
  /** Where it is. */
  readonly cell: number;
  /** Size of its plot, or null when it is hidden. */
  readonly size: number | null;
}

/** A field with its numbers. */
export interface AllotmentsPuzzle {
  /** The field. */
  readonly field: FieldName;
  /** One number per plot. */
  readonly clues: readonly Clue[];
}

/** Fences the plot between two corners, or takes the fence around a cell away. */
export type AllotmentsAction =
  | { readonly type: "fence"; readonly from: number; readonly to: number }
  | { readonly type: "remove"; readonly cell: number };

/** Position of a round. */
export interface AllotmentsState extends AllotmentsPuzzle {
  /** Fenced plots; they never overlap. */
  readonly plots: readonly Plot[];
  /** Fences put up or taken away. */
  readonly moves: number;
}

/** Number of cells of a plot. */
export const sizeOf = ({ left, top, right, bottom }: Plot): number =>
  (right - left + 1) * (bottom - top + 1);

/** The plot between two opposite corners. */
export function plotBetween(cols: number, from: number, to: number): Plot {
  const [x1, y1, x2, y2] = [from % cols, Math.floor(from / cols), to % cols, Math.floor(to / cols)];

  return {
    left: Math.min(x1, x2),
    top: Math.min(y1, y2),
    right: Math.max(x1, x2),
    bottom: Math.max(y1, y2),
  };
}

/** True when the cell lies in the plot. */
export function contains({ left, top, right, bottom }: Plot, cols: number, cell: number): boolean {
  const [x, y] = [cell % cols, Math.floor(cell / cols)];

  return x >= left && x <= right && y >= top && y <= bottom;
}

/** Cells of a plot. */
export const cellsOf = ({ left, top, right, bottom }: Plot, cols: number): number[] =>
  range(bottom - top + 1).flatMap((dy) =>
    range(right - left + 1).map((dx) => (top + dy) * cols + left + dx),
  );

/** What is wrong with a plot in a few words, or null when it is right. */
export function mistakeOf({ field, clues }: AllotmentsPuzzle, plot: Plot): string | null {
  const inside = clues.filter(({ cell }) => contains(plot, FIELDS[field].cols, cell));
  const [clue] = inside;

  if (!clue) return "no number";

  if (inside.length > 1) return `${inside.length} numbers`;

  const size = sizeOf(plot);

  if (clue.size === null) return size < SMALLEST ? "too small" : null;

  return size === clue.size ? null : `${size} of ${clue.size}`;
}

/** Every plot that would be right for a number on its own. */
function candidatesOf({ field, clues }: AllotmentsPuzzle, clue: Clue): number[][] {
  const { cols, rows, largest } = FIELDS[field];
  const [x, y] = [clue.cell % cols, Math.floor(clue.cell / cols)];
  const found: number[][] = [];

  for (let width = 1; width <= Math.min(cols, largest); width++) {
    for (let height = 1; height <= Math.min(rows, Math.floor(largest / width)); height++) {
      const size = width * height;

      if (size < SMALLEST || (clue.size !== null && size !== clue.size)) continue;

      for (let left = Math.max(0, x - width + 1); left <= Math.min(x, cols - width); left++) {
        for (let top = Math.max(0, y - height + 1); top <= Math.min(y, rows - height); top++) {
          const plot = { left, top, right: left + width - 1, bottom: top + height - 1 };

          if (clues.some(({ cell }) => cell !== clue.cell && contains(plot, cols, cell))) continue;

          found.push(cellsOf(plot, cols));
        }
      }
    }
  }

  return found;
}

/**
 * Solves a field the way people do: a cell that only one number can reach belongs to it, and
 * a cell that a number needs in any case is lost for the others. Returns the cells of the
 * plots, or null when that leaves something open, so guessing would be needed.
 */
export function solve(puzzle: AllotmentsPuzzle): number[][] | null {
  const cells = cellCount(FIELDS[puzzle.field]);
  const open = puzzle.clues.map((clue) => candidatesOf(puzzle, clue));

  for (let isChanged = true; isChanged; ) {
    isChanged = false;
    /** Per cell the only number that reaches it, −1 for none and −2 for several. */
    const reach = new Int16Array(cells).fill(-1);
    /** Per cell the number that needs it in any case, or −1. */
    const need = new Int16Array(cells).fill(-1);

    for (const [index, plots] of open.entries()) {
      const counts = new Uint16Array(cells);

      for (const plot of plots) for (const cell of plot) counts[cell] = (counts[cell] ?? 0) + 1;

      for (let cell = 0; cell < cells; cell++) {
        if (counts[cell] === 0) continue;

        reach[cell] = reach[cell] === -1 ? index : -2;

        if (counts[cell] === plots.length) need[cell] = index;
      }
    }

    if (reach.includes(-1)) return null;

    for (const [index, plots] of open.entries()) {
      const own = range(cells).filter((cell) => reach[cell] === index);
      const left = plots.filter(
        (plot) =>
          own.every((cell) => plot.includes(cell)) &&
          plot.every((cell) => need[cell] === -1 || need[cell] === index),
      );

      if (left.length === plots.length) continue;

      open[index] = left;
      isChanged = true;
    }
  }

  return open.every(({ length }) => length === 1) ? open.map(([plot]) => plot as number[]) : null;
}

/** Divides a field into plots at random; null when a single cell is left over. */
function randomPlots(field: FieldName, randomInt: RandomInt): Plot[] | null {
  const { cols, rows, largest } = FIELDS[field];
  const isTaken = new Uint8Array(cols * rows);
  const plots: Plot[] = [];

  for (let cell = 0; cell < cols * rows; cell++) {
    if (isTaken[cell]) continue;

    const [left, top] = [cell % cols, Math.floor(cell / cols)];
    const choices: Plot[] = [];
    let width = 0;

    // Everything above is taken, so only the free cells to the right limit the plot.
    while (left + width < cols && !isTaken[cell + width]) {
      width++;

      for (let height = 1; top + height <= rows && width * height <= largest; height++) {
        if (width * height >= SMALLEST) {
          choices.push({ left, top, right: left + width - 1, bottom: top + height - 1 });
        }
      }
    }

    const plot = choices[randomInt(Math.max(1, choices.length))];

    if (!plot) return null;

    plots.push(plot);

    for (const taken of cellsOf(plot, cols)) isTaken[taken] = 1;
  }

  return plots;
}

/** Hides numbers as long as the field can still be solved. */
function hideSome(puzzle: AllotmentsPuzzle, randomInt: RandomInt): AllotmentsPuzzle {
  let hidden = 0;
  let clues = puzzle.clues;

  for (const index of shuffle(range(clues.length), randomInt)) {
    if (hidden >= clues.length / HIDDEN_SHARE) break;

    const fewer = clues.map((clue, one) => (one === index ? { ...clue, size: null } : clue));

    if (solve({ ...puzzle, clues: fewer })) {
      clues = fewer;
      hidden++;
    }
  }

  return { ...puzzle, clues };
}

/** Divides fields until one can be solved without guessing. */
export function create(
  field: FieldName,
  hasHidden: boolean,
  randomInt: RandomInt,
): AllotmentsPuzzle {
  const { cols } = FIELDS[field];

  while (true) {
    const plots = randomPlots(field, randomInt);

    if (!plots) continue;

    const clues = plots.map((plot) => {
      const cells = cellsOf(plot, cols);

      return { cell: cells[randomInt(cells.length)] as number, size: cells.length };
    });
    const puzzle = { field, clues: clues.toSorted((a, b) => a.cell - b.cell) };

    if (solve(puzzle)) return hasHidden ? hideSome(puzzle, randomInt) : puzzle;
  }
}

/** True for a stored field that can be solved. */
export function isPuzzle(value: unknown): value is AllotmentsPuzzle {
  if (
    !isObject(value) ||
    !isOneOf(value.field, Object.keys(FIELDS) as FieldName[]) ||
    !Array.isArray(value.clues)
  ) {
    return false;
  }

  const { field, clues } = value;
  const setup = FIELDS[field];

  return (
    clues.every(
      (clue) =>
        isObject(clue) &&
        isInt(clue.cell, 0, cellCount(setup) - 1) &&
        (clue.size === null || isInt(clue.size, SMALLEST, setup.largest)),
    ) && solve({ field, clues }) !== null
  );
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is AllotmentsAction {
  if (!isObject(value)) return false;

  const isCell = (cell: unknown) => isInt(cell, 0, Number.MAX_SAFE_INTEGER);

  return value.type === "fence"
    ? isCell(value.from) && isCell(value.to)
    : value.type === "remove" && isCell(value.cell);
}

/** A field without fences. */
export const start = ({ field, clues }: AllotmentsPuzzle): AllotmentsState => ({
  field,
  clues,
  plots: [],
  moves: 0,
});

/** Number of cells inside fences. */
export const coveredCount = ({ plots }: AllotmentsState): number =>
  plots.reduce((sum, plot) => sum + sizeOf(plot), 0);

/** Won when the whole field is divided into right plots; there is no way to lose. */
export const outcome = (state: AllotmentsState): Outcome | null =>
  coveredCount(state) === cellCount(FIELDS[state.field]) &&
  state.plots.every((plot) => mistakeOf(state, plot) === null)
    ? "won"
    : null;

/** Puts up a fence, which replaces those it crosses, or takes one away. */
export function apply(state: AllotmentsState, action: AllotmentsAction): AllotmentsState | null {
  const { cols, rows } = FIELDS[state.field];
  const { plots } = state;

  if (outcome(state)) return null;

  if (action.type === "remove") {
    const left = plots.filter((plot) => !contains(plot, cols, action.cell));

    return left.length === plots.length ? null : { ...state, plots: left, moves: state.moves + 1 };
  }

  const { from, to } = action;

  if (from === to || Math.max(from, to) >= cols * rows) return null;

  const plot = plotBetween(cols, from, to);
  const others = plots.filter(
    (other) =>
      other.right < plot.left ||
      other.left > plot.right ||
      other.bottom < plot.top ||
      other.top > plot.bottom,
  );

  return { ...state, plots: [...others, plot], moves: state.moves + 1 };
}
