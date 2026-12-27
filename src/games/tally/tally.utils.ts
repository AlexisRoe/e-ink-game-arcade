import type { Outcome } from "@/arcade/game.types";
import { isIndexList, isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { cellCount, type GridSize, range, withItem } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** A square grid and the most cells that may be given at the start. */
interface LevelSetup extends GridSize {
  /** Grids that need more given cells are thrown away. */
  readonly mostGiven: number;
}

/** Names of the levels, from easy to hard. */
export const LEVEL_IDS = ["1", "2", "3", "4", "5"] as const;

/** Name of a level. */
export type LevelId = (typeof LEVEL_IDS)[number];

/** All levels. */
export const LEVELS: Readonly<Record<LevelId, LevelSetup>> = {
  1: { cols: 6, rows: 6, mostGiven: 8 },
  2: { cols: 8, rows: 8, mostGiven: 16 },
  3: { cols: 10, rows: 10, mostGiven: 28 },
  4: { cols: 12, rows: 12, mostGiven: 45 },
  5: { cols: 14, rows: 14, mostGiven: 63 },
};

/** Smallest share of cells with a token, in percent. */
const FEWEST_TOKENS_PERCENT = 35;

/** Largest share of cells with a token, in percent. */
const MOST_TOKENS_PERCENT = 50;

/** What the player can note in a cell. */
export const MARKS = ["token", "free", "unsure"] as const;

/** A note of the player. */
export type Mark = (typeof MARKS)[number];

/** What is fixed at the start of a round. */
export interface TallyPuzzle {
  /** The level, which sets the size. */
  readonly level: LevelId;
  /** Cells with a token. */
  readonly tokens: readonly number[];
  /** Cells that are shown from the start, with or without a token. */
  readonly given: readonly number[];
}

/** Marks a cell; the mark it already has is taken away. */
export interface TallyAction {
  /** The mark. */
  readonly type: Mark;
  /** Where. */
  readonly cell: number;
}

/** Position of a round. */
export interface TallyState extends TallyPuzzle {
  /** What is known per cell: the given cells and the marks of the player. */
  readonly marks: readonly (Mark | null)[];
  /** Marks set or taken away. */
  readonly moves: number;
}

/** A row or column with its number. */
export interface Line {
  /** Its cells. */
  readonly cells: readonly number[];
  /** Tokens it contains in the solution. */
  readonly count: number;
}

/** The numbers of a grid. */
export interface Lines {
  /** From top to bottom. */
  readonly rows: readonly Line[];
  /** From left to right. */
  readonly cols: readonly Line[];
}

/** All rows and columns with their numbers. */
export function linesOf({ level, tokens }: Pick<TallyPuzzle, "level" | "tokens">): Lines {
  const { cols, rows } = LEVELS[level];
  const hasToken = new Set(tokens);
  const lineOf = (cells: number[]): Line => ({
    cells,
    count: cells.filter((cell) => hasToken.has(cell)).length,
  });

  return {
    rows: range(rows).map((y) => lineOf(range(cols).map((x) => y * cols + x))),
    cols: range(cols).map((x) => lineOf(range(rows).map((y) => y * cols + x))),
  };
}

/** What is given at the start, per cell. */
function givenMarks({ level, tokens, given }: TallyPuzzle): (Mark | null)[] {
  const marks = new Array<Mark | null>(cellCount(LEVELS[level])).fill(null);

  for (const cell of given) marks[cell] = tokens.includes(cell) ? "token" : "free";

  return marks;
}

/**
 * Solves a grid by counting only: a line with all its tokens is free elsewhere, and a line
 * with just enough open cells has a token in each. Returns the cells with a token, or null
 * when that leaves a cell open. Counting gets stuck exactly when there is a second solution,
 * so a result also proves that it is the only one (ADR 0013).
 */
export function solve(puzzle: TallyPuzzle): number[] | null {
  const marks = givenMarks(puzzle);
  const { rows, cols } = linesOf(puzzle);
  const lines = [...rows, ...cols];

  for (let isChanged = true; isChanged; ) {
    isChanged = false;

    for (const { cells, count } of lines) {
      const open = cells.filter((cell) => marks[cell] === null);
      const missing = count - cells.filter((cell) => marks[cell] === "token").length;

      if (open.length === 0 || (missing !== 0 && missing !== open.length)) continue;

      for (const cell of open) marks[cell] = missing === 0 ? "free" : "token";

      isChanged = true;
    }
  }

  return marks.includes(null)
    ? null
    : range(marks.length).filter((cell) => marks[cell] === "token");
}

/** True when a token is left to find. */
const hasHiddenToken = ({ tokens, given }: TallyPuzzle): boolean =>
  tokens.some((cell) => !given.includes(cell));

/** Lays tokens until a grid needs few given cells for its only solution. */
export function create(level: LevelId, randomInt: RandomInt): TallyPuzzle {
  const { mostGiven, ...size } = LEVELS[level];
  const cells = range(cellCount(size));

  while (true) {
    const percent =
      FEWEST_TOKENS_PERCENT + randomInt(MOST_TOKENS_PERCENT - FEWEST_TOKENS_PERCENT + 1);
    const tokens = shuffle(cells, randomInt)
      .slice(0, Math.round((cells.length * percent) / 100))
      .toSorted((a, b) => a - b);
    let puzzle: TallyPuzzle = { level, tokens, given: cells };

    for (const cell of shuffle(cells, randomInt)) {
      const fewer = { ...puzzle, given: puzzle.given.filter((one) => one !== cell) };

      if (solve(fewer)) puzzle = fewer;
    }

    if (puzzle.given.length <= mostGiven && hasHiddenToken(puzzle)) return puzzle;
  }
}

/** True for a stored grid with exactly one solution that is not shown yet. */
export function isPuzzle(value: unknown): value is TallyPuzzle {
  if (!isObject(value) || !isOneOf(value.level, LEVEL_IDS)) return false;

  const { level, tokens, given } = value;
  const cells = cellCount(LEVELS[level]);

  if (!isIndexList(tokens, cells) || !isIndexList(given, cells)) return false;

  const puzzle = { level, tokens, given };

  return hasHiddenToken(puzzle) && solve(puzzle) !== null;
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is TallyAction {
  return (
    isObject(value) && isOneOf(value.type, MARKS) && isInt(value.cell, 0, Number.MAX_SAFE_INTEGER)
  );
}

/** The grid with its given cells only. */
export const start = ({ level, tokens, given }: TallyPuzzle): TallyState => ({
  level,
  tokens,
  given,
  marks: givenMarks({ level, tokens, given }),
  moves: 0,
});

/** Number of cells marked as tokens, with the given ones. */
export const tokenCount = ({ marks }: TallyState): number =>
  marks.filter((mark) => mark === "token").length;

/** Won when exactly the right cells are tokens; other marks do not matter. Nobody can lose. */
export const outcome = (state: TallyState): Outcome | null =>
  tokenCount(state) === state.tokens.length &&
  state.tokens.every((cell) => state.marks[cell] === "token")
    ? "won"
    : null;

/** Sets, replaces or takes away a mark. Given cells stay as they are. */
export function apply(state: TallyState, { type, cell }: TallyAction): TallyState | null {
  if (cell >= state.marks.length || state.given.includes(cell) || outcome(state)) return null;

  const mark = state.marks[cell] === type ? null : type;

  return { ...state, marks: withItem(state.marks, cell, mark), moves: state.moves + 1 };
}
