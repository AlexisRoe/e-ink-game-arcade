import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject } from "@/storage/guards.utils";
import { withItem } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";
import { FIGURES } from "./tangram-figures.constants";
import {
  areaOf,
  cornersOf,
  distance,
  exactCorners,
  isHit,
  isInside,
  isOutlineCorner,
  isOverlapping,
  middleOf,
  PIECE_NUMBERS,
  PIECES,
  type Point,
  type Pose,
  posesAt,
  type Shape,
  sharedArea,
  TURNS,
  toExact,
  toPoint,
} from "./tangram-shapes.utils";
import { type Bounds, boundsOf } from "./tangram-view.utils";

/** Names of the levels, from easy to hard. */
export const LEVEL_IDS = ["easy", "normal", "hard"] as const;

/** How a piece is held, no matter where. */
export type Hold = Pick<Pose, "turn" | "isFlipped">;

/** A piece that was not turned yet. */
const UNTURNED: Hold = { turn: 0, isFlipped: false };

/** Name of a level. */
export type LevelId = (typeof LEVEL_IDS)[number];

/** Choice that takes figures from every level. */
export const ALL_LEVELS = "all";

/** Largest number in a stored position; every figure is much smaller. */
const LARGEST_NUMBER = 99;

/** How far a piece may jump from where it was put to a place where it fits. */
const REACH = 1.2;

/** Free space between the figure and the pieces beside it. */
const GAP = 1;

/** Pieces that lie left and right of the figure at the start, from top to bottom. */
const PARKED = [
  [0, 1, 2],
  [3, 4, 5, 6],
] as const;

/** Difference in area below which two pieces lie on the same place. */
const SAME_AREA = 1e-3;

/** What is fixed at the start of a round. */
export interface TangramPuzzle {
  /** Name of the figure in `FIGURES`. */
  readonly figure: string;
}

/** Puts a piece somewhere, or asks for a hint. */
export type TangramAction =
  ({ readonly type: "place"; readonly piece: number } & Pose) | { readonly type: "hint" };

/** Position of a round. */
export interface TangramState extends TangramPuzzle {
  /** Where each piece lies, on the figure or beside it. */
  readonly poses: readonly Pose[];
  /** Moves and turns of the player. */
  readonly moves: number;
  /** Hints taken. */
  readonly hints: number;
}

/** Form of the piece with this number. */
export const shapeOf = (piece: number): Shape => PIECES[piece] as Shape;

/** One way to compose a figure: a pose per piece. */
export const solutionOf = (figure: string): Pose[] =>
  (FIGURES[figure]?.rows ?? []).map(([turn, isFlipped, ...at]) => ({
    turn,
    isFlipped: isFlipped === 1,
    at,
  }));

/** The figure as polygons without overlaps. */
export const groundOf = (figure: string): Point[][] =>
  solutionOf(figure).map((pose, piece) => cornersOf(shapeOf(piece), pose));

/** Picks a figure of a level. */
export function create(level: LevelId | typeof ALL_LEVELS, randomInt: RandomInt): TangramPuzzle {
  const figures = Object.keys(FIGURES).filter(
    (figure) => level === ALL_LEVELS || FIGURES[figure]?.level === level,
  );

  return { figure: figures[randomInt(figures.length)] as string };
}

/** True for a known figure. */
export const isPuzzle = (value: unknown): value is TangramPuzzle =>
  isObject(value) && typeof value.figure === "string" && Object.hasOwn(FIGURES, value.figure);

/** True for a well-formed action. */
export function isAction(value: unknown): value is TangramAction {
  if (!isObject(value)) return false;

  if (value.type === "hint") return true;

  if (!isInt(value.piece, 0, PIECES.length - 1)) return false;

  return (
    value.type === "place" &&
    isInt(value.turn, 0, TURNS - 1) &&
    typeof value.isFlipped === "boolean" &&
    Array.isArray(value.at) &&
    value.at.length === 4 &&
    value.at.every((number) => isInt(number, -LARGEST_NUMBER, LARGEST_NUMBER))
  );
}

/** The pose of a piece whose middle is close to a point. */
function poseAround(piece: number, hold: Hold, [x, y]: Point): Pose {
  const { turn, isFlipped } = hold;
  const [dx, dy] = middleOf(cornersOf(shapeOf(piece), { turn, isFlipped, at: [0, 0, 0, 0] }));

  return { turn, isFlipped, at: toExact([x - dx, y - dy]) };
}

/** Where the pieces lie beside a figure at the start. */
export function parkedPoses(figure: string): Pose[] {
  const { x, y, width, height } = boundsOf(groundOf(figure).flat());
  const poses: Pose[] = [];

  PARKED.forEach((column, side) => {
    const sizes = column.map((piece) =>
      boundsOf(cornersOf(shapeOf(piece), { ...UNTURNED, at: [0, 0, 0, 0] })),
    );
    const total = sizes.reduce((sum, size) => sum + size.height, (column.length - 1) * GAP);
    let top = y + (height - total) / 2;

    column.forEach((piece, index) => {
      const size = sizes[index] as Bounds;
      const left = side === 0 ? x - GAP - size.width : x + width + GAP;
      poses[piece] = { ...UNTURNED, at: toExact([left, top]) };
      top += size.height + GAP;
    });
  });

  return poses;
}

/** The figure with all pieces beside it. */
export const start = ({ figure }: TangramPuzzle): TangramState => ({
  figure,
  poses: parkedPoses(figure),
  moves: 0,
  hints: 0,
});

/** The pieces as polygons. */
export const piecesOf = ({ poses }: Pick<TangramState, "poses">): Point[][] =>
  poses.map((pose, piece) => cornersOf(shapeOf(piece), pose));

/** Pieces that lie on the figure and on no other piece. */
export function fittingPieces(state: TangramState): number[] {
  const ground = groundOf(state.figure);
  const pieces = piecesOf(state);

  return PIECE_NUMBERS.filter((piece) => fits(piece, pieces[piece] ?? [], pieces, ground));
}

/** Won when all pieces fit: then they fill the figure, whichever way it is. */
export const outcome = (state: TangramState): Outcome | null =>
  fittingPieces(state).length === PIECES.length ? "won" : null;

/** True when a piece would lie on the figure and on no other piece. */
function fits(
  piece: number,
  corners: readonly Point[],
  pieces: readonly (readonly Point[])[],
  ground: readonly (readonly Point[])[],
): boolean {
  return (
    pieces.every((other, index) => index === piece || !isOverlapping(corners, other)) &&
    isInside(corners, ground)
  );
}

/**
 * Where a piece comes to lie when its middle is put on a point. If it fits nearby with a
 * corner at a corner of the outline or of a fitting piece, it goes there; otherwise it
 * stays where it was put.
 */
export function settle(state: TangramState, piece: number, hold: Hold, middle: Point): Pose {
  const shape = shapeOf(piece);
  const ground = groundOf(state.figure);
  const pieces = piecesOf(state);
  const points = [
    ...solutionOf(state.figure)
      .flatMap((pose, index) => exactCorners(shapeOf(index), pose))
      .filter((point) => isOutlineCorner(toPoint(point), ground)),
    ...fittingPieces(state)
      .filter((other) => other !== piece)
      .flatMap((other) => exactCorners(shapeOf(other), state.poses[other] as Pose)),
  ];
  const place = posesAt(shape, hold.turn, hold.isFlipped, points)
    .map((pose) => {
      const corners = cornersOf(shape, pose);

      return { pose, corners, away: distance(middleOf(corners), middle) };
    })
    .filter(({ away }) => away <= REACH)
    .toSorted((a, b) => a.away - b.away)
    .find(({ corners }) => fits(piece, corners, pieces, ground));

  return place?.pose ?? poseAround(piece, hold, middle);
}

/** The piece at a point, or null. The last one of `order` lies on top. */
export function pieceAt(
  state: TangramState,
  point: Point,
  order: readonly number[] = PIECE_NUMBERS,
): number | null {
  const pieces = piecesOf(state);

  return order.findLast((piece) => isHit(pieces[piece] ?? [], point)) ?? null;
}

/** Puts one piece where the solution has it, and what lies in its way back beside the figure. */
function giveHint(state: TangramState): TangramState | null {
  const solution = groundOf(state.figure);
  const pieces = piecesOf(state);
  const isRight = (piece: number, place: number): boolean => {
    const target = solution[place] ?? [];

    return (
      shapeOf(piece) === shapeOf(place) &&
      sharedArea(pieces[piece] ?? [], target) > areaOf(target) - SAME_AREA
    );
  };
  const place = PIECE_NUMBERS.find((one) => !PIECE_NUMBERS.some((piece) => isRight(piece, one)));

  if (place === undefined) return null;

  // Two pieces have a twin: take one that is not used yet, or else one that lies wrong.
  const fitting = fittingPieces(state);
  const [piece] = PIECE_NUMBERS.filter(
    (one) => shapeOf(one) === shapeOf(place) && !PIECE_NUMBERS.some((other) => isRight(one, other)),
  ).toSorted((a, b) => Number(fitting.includes(a)) - Number(fitting.includes(b)));

  if (piece === undefined) return null;

  const parked = parkedPoses(state.figure);
  const poses = state.poses.map((pose, index) =>
    isOverlapping(pieces[index] ?? [], solution[place] ?? []) ? (parked[index] as Pose) : pose,
  );

  return {
    ...state,
    poses: withItem(poses, piece, solutionOf(state.figure)[place] as Pose),
    hints: state.hints + 1,
  };
}

/** Plays an action, or returns null when it changes nothing or the figure is complete. */
export function apply(state: TangramState, action: TangramAction): TangramState | null {
  if (outcome(state)) return null;

  if (action.type === "hint") return giveHint(state);

  const { piece, turn, isFlipped, at } = action;
  const pose = { turn, isFlipped, at };

  return isSamePose(pose, state.poses[piece] as Pose)
    ? null
    : { ...state, poses: withItem(state.poses, piece, pose), moves: state.moves + 1 };
}

/** True when two poses are the same. */
export const isSamePose = (one: Pose, other: Pose): boolean =>
  one.turn === other.turn &&
  one.isFlipped === other.isFlipped &&
  one.at.every((number, index) => number === other.at[index]);
