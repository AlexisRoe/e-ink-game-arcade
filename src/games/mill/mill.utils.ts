import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { range } from "@/utils/grid.utils";

/** Who plays against the person: the tablet at three strengths, or a second person. */
export const LEVELS = ["easy", "medium", "hard", "friend"] as const;

/** Strength of the tablet, or "friend" for two people. */
export type Level = (typeof LEVELS)[number];

/** Black, which always starts, is 1 and white is 2. */
export type Side = 1 | 2;

/** What is on a point; empty is 0. */
export type Point = 0 | Side;

/** A board with its number of men. */
interface Board {
  /** Column and row of every point on a square grid. */
  readonly points: readonly (readonly [x: number, y: number])[];
  /** Highest column and row. */
  readonly last: number;
  /** Lines along which men move; those with three points can hold a mill. */
  readonly lines: readonly (readonly number[])[];
  /** Men per side. */
  readonly men: number;
  /** With only three men left, a side may move to any free point. */
  readonly canJump: boolean;
}

/** Three squares, joined in the middle of their sides. */
const NINE = {
  points: [
    [0, 0],
    [3, 0],
    [6, 0],
    [1, 1],
    [3, 1],
    [5, 1],
    [2, 2],
    [3, 2],
    [4, 2],
    [0, 3],
    [1, 3],
    [2, 3],
    [4, 3],
    [5, 3],
    [6, 3],
    [2, 4],
    [3, 4],
    [4, 4],
    [1, 5],
    [3, 5],
    [5, 5],
    [0, 6],
    [3, 6],
    [6, 6],
  ],
  last: 6,
  lines: [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [9, 10, 11],
    [12, 13, 14],
    [15, 16, 17],
    [18, 19, 20],
    [21, 22, 23],
    [0, 9, 21],
    [3, 10, 18],
    [6, 11, 15],
    [1, 4, 7],
    [16, 19, 22],
    [8, 12, 17],
    [5, 13, 20],
    [2, 14, 23],
  ],
  men: 9,
  canJump: true,
} as const satisfies Board;

/** All boards by name. */
export const BOARDS = {
  nine: NINE,
  "nine-no-jump": { ...NINE, canJump: false },
  six: {
    points: [
      [0, 0],
      [2, 0],
      [4, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 2],
      [1, 2],
      [3, 2],
      [4, 2],
      [1, 3],
      [2, 3],
      [3, 3],
      [0, 4],
      [2, 4],
      [4, 4],
    ],
    last: 4,
    lines: [
      [0, 1, 2],
      [3, 4, 5],
      [10, 11, 12],
      [13, 14, 15],
      [0, 6, 13],
      [3, 7, 10],
      [5, 8, 12],
      [2, 9, 15],
      [1, 4],
      [6, 7],
      [8, 9],
      [11, 14],
    ],
    men: 6,
    canJump: false,
  },
} as const satisfies Record<string, Board>;

/** Name of a board. */
export type BoardName = keyof typeof BOARDS;

/** Every name of a board. */
export const BOARD_NAMES = Object.keys(BOARDS) as BoardName[];

/** Men a side needs to go on, and to be allowed to jump. */
export const FEWEST_MEN = 3;

/** Moves without a capture after which the game is a draw. */
export const QUIET_LIMIT = 50;

/** Times the same position may appear before the game is a draw. */
const REPETITIONS = 3;

/** What is fixed at the start of a round. */
export interface MillPuzzle {
  /** The board. */
  readonly board: BoardName;
  /** Opponent. */
  readonly level: Level;
  /** Colour of the person; between two people that is the first one. */
  readonly human: Side;
}

/** Places a man, or moves one, and takes a man of the other side after closing a mill. */
export interface MillAction {
  /** Point it comes from, or null for a man from the hand. */
  readonly from: number | null;
  /** Point it goes to. */
  readonly to: number;
  /** Point of the man that is taken, or null. */
  readonly take: number | null;
}

/** Position of a round. */
export interface MillState extends MillPuzzle {
  /** Men on the points. */
  readonly points: readonly Point[];
  /** Men still to place: of black, of white. */
  readonly hands: readonly [number, number];
  /** Who plays, or null at the end. */
  readonly turn: Side | null;
  /** Winner, 0 for a draw, or null while the game goes on. */
  readonly winner: Point | null;
  /** The last move, or null at the start. */
  readonly last: MillAction | null;
  /** Moves since the last capture, once all men are placed. */
  readonly quiet: number;
  /** Positions since the last capture. */
  readonly seen: readonly string[];
  /** Moves of the person; between two people of both. */
  readonly moves: number;
}

/** What can be worked out about a board once. */
interface Geometry {
  /** Points next to each point. */
  readonly beside: readonly (readonly number[])[];
  /** Mills through each point, without the point itself. */
  readonly millsAt: readonly (readonly (readonly [number, number])[])[];
  /** Every mill. */
  readonly mills: readonly (readonly number[])[];
}

/** Works out neighbours and mills. */
function geometryOf({ points, lines }: Board): Geometry {
  const mills = lines.filter((line) => line.length === FEWEST_MEN);

  return {
    mills,
    beside: points.map((_, point) =>
      lines.flatMap((line) => {
        const index = line.indexOf(point);

        return index < 0
          ? []
          : [line[index - 1], line[index + 1]].filter((next) => next !== undefined);
      }),
    ),
    millsAt: points.map((_, point) =>
      mills
        .filter((mill) => mill.includes(point))
        .map((mill) => mill.filter((other) => other !== point) as [number, number]),
    ),
  };
}

/** Neighbours and mills per board. */
export const GEOMETRY: Readonly<Record<BoardName, Geometry>> = {
  nine: geometryOf(BOARDS.nine),
  "nine-no-jump": geometryOf(BOARDS["nine-no-jump"]),
  six: geometryOf(BOARDS.six),
};

/** The other colour. */
export const other = (side: Side): Side => (side === 1 ? 2 : 1);

/** Number of men of a colour on the board. */
export function countOf(points: readonly Point[], side: Side): number {
  let count = 0;

  for (const man of points) if (man === side) count++;

  return count;
}

/** True when the man on `point` is part of a mill. */
export function isInMill(board: BoardName, points: readonly Point[], point: number): boolean {
  const side = points[point];

  return (
    GEOMETRY[board].millsAt[point]?.some(([a, b]) => points[a] === side && points[b] === side) ??
    false
  );
}

/** Men of `side` that may be taken: those outside of mills, or all when there are none. */
export function takeable(board: BoardName, points: readonly Point[], side: Side): number[] {
  const men = range(points.length).filter((point) => points[point] === side);
  const free = men.filter((point) => !isInMill(board, points, point));

  return free.length ? free : men;
}

/** Free points to which the man on `from` can go; null stands for a man from the hand. */
export function targetsOf(
  board: BoardName,
  points: readonly Point[],
  from: number | null,
): readonly number[] {
  const isFree = (point: number) => points[point] === 0;
  const side = from === null ? 0 : (points[from] as Point);
  const jumps = side === 0 || (BOARDS[board].canJump && countOf(points, side) === FEWEST_MEN);

  return jumps
    ? range(points.length).filter(isFree)
    : (GEOMETRY[board].beside[from as number] ?? []).filter(isFree);
}

/** Every move of `side`. */
export function movesOf(
  board: BoardName,
  points: readonly Point[],
  hand: number,
  side: Side,
): MillAction[] {
  const origins =
    hand > 0 ? [null] : range(points.length).filter((point) => points[point] === side);
  const enemies = takeable(board, points, other(side));

  return origins.flatMap((from) =>
    targetsOf(board, points, from).flatMap((to): MillAction[] => {
      const closes = GEOMETRY[board].millsAt[to]?.some(
        ([a, b]) => points[a] === side && points[b] === side && a !== from && b !== from,
      );

      return closes && enemies.length
        ? enemies.map((take) => ({ from, to, take }))
        : [{ from, to, take: null }];
    }),
  );
}

/** Points after a move. */
export function moved(
  points: readonly Point[],
  { from, to, take }: MillAction,
  side: Side,
): Point[] {
  const next = [...points];

  if (from !== null) next[from] = 0;

  next[to] = side;

  if (take !== null) next[take] = 0;

  return next;
}

/** True for a stored puzzle. */
export function isPuzzle(value: unknown): value is MillPuzzle {
  return (
    isObject(value) &&
    isOneOf(value.board, BOARD_NAMES) &&
    isOneOf(value.level, LEVELS) &&
    isOneOf(value.human, [1, 2])
  );
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is MillAction {
  const isPoint = (point: unknown) => isInt(point, 0, NINE.points.length - 1);

  return (
    isObject(value) &&
    isPoint(value.to) &&
    (value.from === null || isPoint(value.from)) &&
    (value.take === null || isPoint(value.take))
  );
}

/** Empty board. */
export function start(puzzle: MillPuzzle): MillState {
  const { points, men } = BOARDS[puzzle.board];

  return {
    ...puzzle,
    points: points.map(() => 0),
    hands: [men, men],
    turn: 1,
    winner: null,
    last: null,
    quiet: 0,
    seen: [],
    moves: 0,
  };
}

/** Name of a position, to notice repetitions. */
export const positionKey = (points: readonly Point[], turn: Side): string =>
  `${points.join("")}${turn}`;

/** Plays a move and works out whether the game is over. */
export function apply(state: MillState, action: MillAction): MillState | null {
  const { board, turn, hands, level, human } = state;

  if (turn === null) return null;

  const { from, to, take } = action;
  const isLegal = movesOf(board, state.points, hands[turn - 1] as number, turn).some(
    (move) => move.from === from && move.to === to && move.take === take,
  );

  if (!isLegal) return null;

  const enemy = other(turn);
  const points = moved(state.points, action, turn);
  const left: [number, number] = [...hands];

  if (from === null) left[turn - 1] = (left[turn - 1] ?? 0) - 1;

  const enemyHand = left[enemy - 1] ?? 0;
  const quiet = from === null || take !== null ? 0 : state.quiet + 1;
  const key = positionKey(points, enemy);
  const seen = quiet === 0 ? [key] : [...state.seen, key];
  const isBeaten =
    countOf(points, enemy) + enemyHand < FEWEST_MEN ||
    movesOf(board, points, enemyHand, enemy).length === 0;
  const isDraw =
    quiet >= QUIET_LIMIT || seen.filter((other) => other === key).length >= REPETITIONS;
  const winner = isBeaten ? turn : isDraw ? 0 : null;

  return {
    ...state,
    points,
    hands: left,
    turn: winner === null ? enemy : null,
    winner,
    last: action,
    quiet,
    seen,
    moves: state.moves + (level === "friend" || turn === human ? 1 : 0),
  };
}

/** Result from the view of the person, or of black between two people. */
export function outcome({ winner, human }: MillState): Outcome | null {
  if (winner === null) return null;

  if (winner === 0) return "draw";

  return winner === human ? "won" : "lost";
}
