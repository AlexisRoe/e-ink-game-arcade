import type { Outcome } from "@/arcade/game.types";
import { isIndexList, isInt, isObject } from "@/storage/guards.utils";
import { range } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** Cells per row and column. */
export const SIZE = 9;

/** Cells of the sea. */
export const CELLS = SIZE * SIZE;

/** Hidden submarines. */
export const SUB_COUNT = 3;

/** Pings the player may need more than the solver and still reach the par. */
const PAR_ALLOWANCE = 2;

/** Points for finishing exactly at par. */
const PAR_SCORE = 100;

/** Points per ping under or over par. */
const PING_SCORE = 10;

/** Most positions the solver weighs per ping; enough for a good ping and quick on a tablet. */
const SAMPLE_SIZE = 1200;

/** Advantage of a cell that may hide a submarine; less than any real difference. */
const HIT_BONUS = 0.5;

/** Where the submarines hide. */
export interface SonarPuzzle {
  /** Cells of the submarines. */
  readonly subs: readonly number[];
  /** Pings a good player needs. */
  readonly par: number;
}

/** Position of a round. */
export interface SonarState extends SonarPuzzle {
  /** Pinged cells in order. */
  readonly pings: readonly number[];
}

/** Steps between two cells when diagonal steps count as one. */
export function distance(a: number, b: number): number {
  return Math.max(
    Math.abs((a % SIZE) - (b % SIZE)),
    Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)),
  );
}

/** Steps from `cell` to the nearest submarine, found or not. */
export function echo(subs: readonly number[], cell: number): number {
  return Math.min(...subs.map((sub) => distance(sub, cell)));
}

/** Steps between every two cells, worked out once: the solver needs them very often. */
const STEPS = Uint8Array.from({ length: CELLS * CELLS }, (_, pair) =>
  distance(Math.floor(pair / CELLS), pair % CELLS),
);

/**
 * Every way to hide the submarines, as one flat list with three cells per position.
 * A list of lists would be too slow on a tablet.
 */
function allPositions(): Uint8Array {
  const positions = new Uint8Array((CELLS * (CELLS - 1) * (CELLS - 2)) / 2);
  let end = 0;

  for (let a = 0; a < CELLS; a++) {
    for (let b = a + 1; b < CELLS; b++) {
      for (let c = b + 1; c < CELLS; c++) {
        positions[end++] = a;
        positions[end++] = b;
        positions[end++] = c;
      }
    }
  }

  return positions;
}

/** Echo at `cell` for the position that starts at `at` in a flat list. */
function echoAt(positions: Uint8Array, at: number, cell: number): number {
  const row = cell * CELLS;

  return Math.min(
    STEPS[row + (positions[at] as number)] as number,
    STEPS[row + (positions[at + 1] as number)] as number,
    STEPS[row + (positions[at + 2] as number)] as number,
  );
}

/** The cell whose echo splits the possible positions into the smallest groups. */
function bestPing(possible: Uint8Array, pinged: ReadonlySet<number>): number {
  const count = possible.length / SUB_COUNT;
  const stride = Math.max(1, Math.floor(count / SAMPLE_SIZE)) * SUB_COUNT;
  let best = 0;
  let bestSpread = Number.POSITIVE_INFINITY;

  for (let cell = 0; cell < CELLS; cell++) {
    if (pinged.has(cell)) continue;

    const groups = new Array<number>(SIZE).fill(0);

    for (let at = 0; at < possible.length; at += stride) {
      const steps = echoAt(possible, at, cell);
      groups[steps] = (groups[steps] as number) + 1;
    }

    // Between equal cells, one that may hide a submarine is better.
    const spread = groups.reduce((sum, size) => sum + size * size, 0) - (groups[0] ? HIT_BONUS : 0);

    if (spread < bestSpread) {
      best = cell;
      bestSpread = spread;
    }
  }

  return best;
}

/** Pings of a careful player who does not know where the submarines are. */
export function solve(subs: readonly number[]): number[] {
  let possible = allPositions();
  const pinged = new Set<number>();

  while (subs.some((sub) => !pinged.has(sub))) {
    const isKnown = possible.length === SUB_COUNT;
    const cell =
      (isKnown ? possible.find((sub) => !pinged.has(sub)) : undefined) ??
      bestPing(possible, pinged);
    const heard = echo(subs, cell);
    let end = 0;
    pinged.add(cell);

    for (let at = 0; at < possible.length; at += SUB_COUNT) {
      if (echoAt(possible, at, cell) !== heard) continue;

      possible.copyWithin(end, at, at + SUB_COUNT);
      end += SUB_COUNT;
    }

    possible = possible.subarray(0, end);
  }

  return [...pinged];
}

/** Hides the submarines and works out the par. */
export function create(randomInt: RandomInt): SonarPuzzle {
  const subs = shuffle(range(CELLS), randomInt).slice(0, SUB_COUNT);

  return { subs, par: solve(subs).length + PAR_ALLOWANCE };
}

/** True for a stored puzzle. */
export function isPuzzle(value: unknown): value is SonarPuzzle {
  return (
    isObject(value) &&
    isIndexList(value.subs, CELLS) &&
    value.subs.length === SUB_COUNT &&
    isInt(value.par, SUB_COUNT, CELLS)
  );
}

/** Quiet sea. */
export const start = ({ subs, par }: SonarPuzzle): SonarState => ({ subs, par, pings: [] });

/** Submarines found so far. */
export const foundCount = ({ subs, pings }: SonarState): number =>
  subs.filter((sub) => pings.includes(sub)).length;

/** Won when all submarines are found. */
export const outcome = (state: SonarState): Outcome | null =>
  foundCount(state) === SUB_COUNT ? "won" : null;

/** Pings a new cell. */
export function apply(state: SonarState, cell: number): SonarState | null {
  if (cell >= CELLS || state.pings.includes(cell) || outcome(state)) return null;

  return { ...state, pings: [...state.pings, cell] };
}

/** 100 points at par, 10 more or less per ping, never below 0. */
export const score = ({ par, pings }: SonarState): number =>
  Math.max(0, PAR_SCORE + (par - pings.length) * PING_SCORE);

/** Cells that cannot hide a submarine: closer to a ping than its echo says. */
export function emptyWater({ subs, pings }: SonarState): boolean[] {
  const echoes = pings.map((ping) => ({ ping, steps: echo(subs, ping) }));

  return range(CELLS).map((cell) => echoes.some(({ ping, steps }) => distance(ping, cell) < steps));
}
