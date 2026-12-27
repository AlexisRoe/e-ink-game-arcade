import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { neighbours, ORTHOGONAL, range } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** Lights per row and column, as offered in the options. */
export const SIZES = [3, 4, 5] as const;

/** Fewest taps a new puzzle needs, per size. */
const MIN_TAPS: Readonly<Record<number, number>> = { 3: 3, 4: 4, 5: 6 };

/** Lights at the start. */
export interface BlackoutPuzzle {
  /** Lights per row and column. */
  readonly size: number;
  /** Lights that are on, row by row. */
  readonly lights: readonly boolean[];
}

/** Position of a round. */
export interface BlackoutState extends BlackoutPuzzle {
  /** Taps made. */
  readonly taps: number;
  /** Fewest taps from the start of the round. */
  readonly best: number;
}

/** Lights after a tap on `cell`: it and its direct neighbours change. */
export function press(size: number, lights: readonly boolean[], cell: number): boolean[] {
  const changed = [cell, ...neighbours({ cols: size, rows: size }, cell, ORTHOGONAL)];

  return lights.map((isOn, index) => isOn !== changed.includes(index));
}

/**
 * The shortest list of cells to tap, or null when the lights cannot be put out. Once the
 * taps in the first row are chosen, every other row must put out the row above it, so
 * trying all first rows finds every solution.
 */
export function solve({ size, lights }: BlackoutPuzzle): number[] | null {
  let best: number[] | null = null;

  for (let choice = 0; choice < 2 ** size; choice++) {
    let rest: readonly boolean[] = lights;
    const taps: number[] = [];

    for (const cell of range(size * size)) {
      const isTapped = cell < size ? ((choice >> cell) & 1) === 1 : rest[cell - size];

      if (isTapped) {
        rest = press(size, rest, cell);
        taps.push(cell);
      }
    }

    if (!rest.includes(true) && (best === null || taps.length < best.length)) best = taps;
  }

  return best;
}

/** Taps random cells of a dark board, so the same taps put the lights out again. */
export function create(size: number, randomInt: RandomInt): BlackoutPuzzle {
  const fewest = MIN_TAPS[size] ?? 1;

  while (true) {
    const count = fewest + randomInt(size);
    const lights = shuffle(range(size * size), randomInt)
      .slice(0, count)
      .reduce<boolean[]>(
        (current, cell) => press(size, current, cell),
        new Array<boolean>(size * size).fill(false),
      );
    const puzzle = { size, lights };

    if ((solve(puzzle)?.length ?? 0) >= fewest) return puzzle;
  }
}

/** True for stored lights that can be put out. */
export function isPuzzle(value: unknown): value is BlackoutPuzzle {
  if (
    !isObject(value) ||
    !isOneOf(value.size, SIZES) ||
    !Array.isArray(value.lights) ||
    value.lights.length !== value.size ** 2 ||
    !value.lights.every((light) => typeof light === "boolean")
  ) {
    return false;
  }

  return (solve({ size: value.size, lights: value.lights })?.length ?? 0) > 0;
}

/** True for a well-formed action. */
export const isAction = (value: unknown): value is number =>
  isInt(value, 0, Number.MAX_SAFE_INTEGER);

/** Lights before the first tap. */
export const start = ({ size, lights }: BlackoutPuzzle): BlackoutState => ({
  size,
  lights,
  taps: 0,
  best: solve({ size, lights })?.length ?? 0,
});

/** Won when every light is out. */
export const outcome = ({ lights }: BlackoutState): Outcome | null =>
  lights.includes(true) ? null : "won";

/** Taps a light. */
export function apply(state: BlackoutState, cell: number): BlackoutState | null {
  if (cell >= state.lights.length || outcome(state)) return null;

  return { ...state, lights: press(state.size, state.lights, cell), taps: state.taps + 1 };
}
