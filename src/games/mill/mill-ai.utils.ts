import { type RandomInt, shuffle } from "@/utils/random.utils";
import {
  type BoardName,
  countOf,
  FEWEST_MEN,
  GEOMETRY,
  type MillAction,
  type MillState,
  moved,
  movesOf,
  other,
  type Point,
  positionKey,
  type Side,
  targetsOf,
} from "./mill.utils";

/** Moves looked ahead per strength. */
const DEPTH = { easy: 1, medium: 3, hard: 5 } as const;

/** One of this many moves of the easy tablet is drawn at random. */
const EASY_SLIP = 3;

/** Most positions looked at per move, so that a slow tablet answers in time. */
const MAX_NODES = 60_000;

/** Values of what a side has. */
const VALUE = { man: 30, mill: 7, openMill: 5, move: 1, win: 10_000, repetition: 15 } as const;

/** Men still to place: of black, of white. */
type Hands = readonly [number, number];

/** Value of a position for `side`. */
function evaluate(board: BoardName, points: readonly Point[], hands: Hands, side: Side): number {
  const enemy = other(side);
  let value =
    VALUE.man *
    (countOf(points, side) +
      (hands[side - 1] ?? 0) -
      countOf(points, enemy) -
      (hands[enemy - 1] ?? 0));

  for (const mill of GEOMETRY[board].mills) {
    let own = 0;
    let enemies = 0;

    for (const point of mill) {
      if (points[point] === side) own++;
      else if (points[point] === enemy) enemies++;
    }

    if (own === FEWEST_MEN) value += VALUE.mill;
    else if (enemies === FEWEST_MEN) value -= VALUE.mill;
    else if (own === FEWEST_MEN - 1 && enemies === 0) value += VALUE.openMill;
    else if (enemies === FEWEST_MEN - 1 && own === 0) value -= VALUE.openMill;
  }

  for (const [point, man] of points.entries()) {
    if (man === 0) continue;

    const free = targetsOf(board, points, point).length;
    value += VALUE.move * (man === side ? free : -free);
  }

  return value;
}

/** Men to place after a move of `side`. */
const handsAfter = (hands: Hands, { from }: MillAction, side: Side): Hands =>
  from === null ? [hands[0] - (side === 1 ? 1 : 0), hands[1] - (side === 2 ? 1 : 0)] : hands;

/** Value of a position for `side`, who is to move (alpha-beta). */
function lookAhead(
  search: { readonly board: BoardName; nodes: number },
  points: readonly Point[],
  hands: Hands,
  side: Side,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const { board } = search;
  const hand = hands[side - 1] ?? 0;
  search.nodes--;

  // A win that comes sooner is worth more.
  if (countOf(points, side) + hand < FEWEST_MEN) return -VALUE.win - depth;

  if (depth <= 0 || search.nodes <= 0) return evaluate(board, points, hands, side);

  const moves = movesOf(board, points, hand, side);

  if (moves.length === 0) return -VALUE.win - depth;

  let best = alpha;

  // Captures first: they cut off most of the search.
  for (const move of moves.toSorted((a, b) => Number(b.take !== null) - Number(a.take !== null))) {
    const next = moved(points, move, side);
    const left = handsAfter(hands, move, side);
    best = Math.max(best, -lookAhead(search, next, left, other(side), depth - 1, -beta, -best));

    if (best >= beta) break;
  }

  return best;
}

/** The tablet's move, or null when it is not its turn. Equally good moves are drawn. */
export function respond(state: MillState, randomInt: RandomInt): MillAction | null {
  const { board, level, turn, human, points, hands, seen } = state;

  if (level === "friend" || turn === null || turn === human) return null;

  const moves = shuffle(movesOf(board, points, hands[turn - 1] ?? 0, turn), randomInt);

  if (level === "easy" && randomInt(EASY_SLIP) === 0) return moves[0] ?? null;

  let best: MillAction | null = null;
  let bestValue = -Infinity;

  for (const move of moves) {
    const search = { board, nodes: Math.ceil(MAX_NODES / moves.length) };
    const next = moved(points, move, turn);
    const left = handsAfter(hands, move, turn);
    // Coming back to an old position makes no progress.
    const penalty = seen.includes(positionKey(next, other(turn))) ? VALUE.repetition : 0;
    // Only a value above the best one so far matters, which cuts off most of the search.
    const beta = -(bestValue + penalty);
    const value =
      -lookAhead(search, next, left, other(turn), DEPTH[level] - 1, -Infinity, beta) - penalty;

    if (value > bestValue) {
      best = move;
      bestValue = value;
    }
  }

  return best;
}
