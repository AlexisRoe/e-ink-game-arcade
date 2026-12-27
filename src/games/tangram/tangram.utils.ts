import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject } from "@/storage/guards.utils";
import { withItem } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";
import { FIGURES } from "./tangram-figures.constants";
import {
  areaOf,
  cornersOf,
  distance,
  type Exact,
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
  toPoint,
} from "./tangram-shapes.utils";

/** Names of the levels, from easy to hard. */
export const LEVEL_IDS = ["easy", "normal", "hard"] as const;

/** Name of a level. */
export type LevelId = (typeof LEVEL_IDS)[number];

/** Choice that takes figures from every level. */
export const ALL_LEVELS = "all";

/** Largest number in a stored position; every figure is much smaller. */
const LARGEST_NUMBER = 99;

/** How far from the middle of a piece a tap may be, in units of a figure. */
const REACH = 3;

/** Difference in area below which two pieces lie on the same place. */
const SAME_AREA = 1e-3;

/** What is fixed at the start of a round. */
export interface TangramPuzzle {
  /** Name of the figure in `FIGURES`. */
  readonly figure: string;
}

/** Lays a piece, takes one back, or asks for a hint. */
export type TangramAction =
  | ({ readonly type: "lay"; readonly piece: number } & Pose)
  | { readonly type: "lift"; readonly piece: number }
  | { readonly type: "hint" };

/** Position of a round. */
export interface TangramState extends TangramPuzzle {
  /** Where each piece lies, or null while it is not used. */
  readonly laid: readonly (Pose | null)[];
  /** Pieces laid or taken back by the player. */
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
    value.type === "lift" ||
    (value.type === "lay" &&
      isInt(value.turn, 0, TURNS - 1) &&
      typeof value.isFlipped === "boolean" &&
      Array.isArray(value.at) &&
      value.at.length === 4 &&
      value.at.every((number) => isInt(number, -LARGEST_NUMBER, LARGEST_NUMBER)))
  );
}

/** The empty outline. */
export const start = ({ figure }: TangramPuzzle): TangramState => ({
  figure,
  laid: PIECES.map(() => null),
  moves: 0,
  hints: 0,
});

/** Corners of a laid piece, or null. */
function laidCorners({ laid }: TangramState, piece: number): Point[] | null {
  const pose = laid[piece];

  return pose ? cornersOf(shapeOf(piece), pose) : null;
}

/** Number of laid pieces. */
export const laidCount = ({ laid }: TangramState): number => laid.filter(Boolean).length;

/** Won when all pieces lie: they cannot overlap or stick out, so they fill the figure. */
export const outcome = (state: TangramState): Outcome | null =>
  laidCount(state) === PIECES.length ? "won" : null;

/** True when a piece lies on the figure and on no other piece. */
function fits(state: TangramState, corners: readonly Point[], ground: readonly Point[][]): boolean {
  const isFree = PIECE_NUMBERS.every((other) => {
    const laid = laidCorners(state, other);

    return !laid || !isOverlapping(corners, laid);
  });

  return isFree && isInside(corners, ground);
}

/**
 * The pose nearest to a tap in which a corner of the piece meets a corner of the outline or
 * of a laid piece, and in which it fits. Null when there is none within reach.
 */
export function snap(
  state: TangramState,
  piece: number,
  { turn, isFlipped }: Pick<Pose, "turn" | "isFlipped">,
  tap: Point,
): Pose | null {
  const shape = shapeOf(piece);
  const ground = groundOf(state.figure);
  const cornersAll = (poses: readonly (Pose | null)[]): Exact[] =>
    poses.flatMap((pose, index) => (pose ? exactCorners(shapeOf(index), pose) : []));
  const points = [
    ...cornersAll(solutionOf(state.figure)).filter((point) =>
      isOutlineCorner(toPoint(point), ground),
    ),
    ...cornersAll(state.laid),
  ];

  return (
    posesAt(shape, turn, isFlipped, points)
      .map((pose) => {
        const corners = cornersOf(shape, pose);

        return { pose, corners, away: distance(middleOf(corners), tap) };
      })
      .filter(({ away }) => away <= REACH)
      .toSorted((a, b) => a.away - b.away)
      .find(({ corners }) => fits(state, corners, ground))?.pose ?? null
  );
}

/** The laid piece at a point, or null. */
export function pieceAt(state: TangramState, point: Point): number | null {
  return (
    PIECE_NUMBERS.find((piece) => {
      const corners = laidCorners(state, piece);

      return corners !== null && isHit(corners, point);
    }) ?? null
  );
}

/** Lays one piece where the solution has it, and takes away what lies in its way. */
function giveHint(state: TangramState): TangramState | null {
  const solution = solutionOf(state.figure);
  const isRight = (piece: number, place: number): boolean => {
    const corners = laidCorners(state, piece);
    const target = cornersOf(shapeOf(place), solution[place] as Pose);

    return (
      corners !== null &&
      shapeOf(piece) === shapeOf(place) &&
      sharedArea(corners, target) > areaOf(target) - SAME_AREA
    );
  };
  const place = PIECE_NUMBERS.find((one) => !PIECE_NUMBERS.some((piece) => isRight(piece, one)));

  if (place === undefined) return null;

  // Two pieces have a twin: take one that is not used yet, or else one that lies wrong.
  const [piece] = PIECE_NUMBERS.filter(
    (one) => shapeOf(one) === shapeOf(place) && !PIECE_NUMBERS.some((other) => isRight(one, other)),
  ).toSorted((a, b) => Number(state.laid[a] !== null) - Number(state.laid[b] !== null));

  if (piece === undefined) return null;

  const pose = solution[place] as Pose;
  const target = cornersOf(shapeOf(place), pose);
  const laid = state.laid.map((other, index) => {
    const corners = laidCorners(state, index);

    return corners && isOverlapping(corners, target) ? null : other;
  });

  return { ...state, laid: withItem(laid, piece, pose), hints: state.hints + 1 };
}

/** Plays an action, or returns null when it is against the rules. */
export function apply(state: TangramState, action: TangramAction): TangramState | null {
  if (outcome(state)) return null;

  if (action.type === "hint") return giveHint(state);

  const { piece } = action;
  const moves = state.moves + 1;

  if (action.type === "lift") {
    return state.laid[piece] ? { ...state, laid: withItem(state.laid, piece, null), moves } : null;
  }

  const { turn, isFlipped, at } = action;
  const pose = { turn, isFlipped, at };

  return !state.laid[piece] && fits(state, cornersOf(shapeOf(piece), pose), groundOf(state.figure))
    ? { ...state, laid: withItem(state.laid, piece, pose), moves }
    : null;
}
