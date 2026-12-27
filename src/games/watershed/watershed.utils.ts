import type { Outcome } from "@/arcade/game.types";
import { isIndexList, isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { ALL_AROUND, neighbours, ORTHOGONAL, range, withItem } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** Size of the land. */
export const LAND = { cols: 8, rows: 6 } as const;

/** Number of tiles. */
export const TILES = LAND.cols * LAND.rows;

/** Highest ground; the lowest is 0. */
export const MAX_HEIGHT = 3;

/** Height of the springs: hills are higher and hold the water back. */
const SPRING_HEIGHT = 2;

/** Stones per round; each one raises or digs a tile by one level. */
export const STONES = 5;

/** Fields to water. */
export const FIELD_COUNT = 3;

/** Fewest and most tiles under water in the solution, so there is something to watch. */
const STREAM = { min: 9, max: 24 } as const;

/** Fewest steps between a spring and a field. */
const MIN_FIELD_DISTANCE = 3;

/** Fewest stones needed per level of difficulty. */
export const LEVELS = { easy: 2, normal: 3 } as const;

/** Level of difficulty. */
export type Level = keyof typeof LEVELS;

/** The land of a round. */
export interface WatershedPuzzle {
  /** Height per tile. */
  readonly heights: readonly number[];
  /** Tile where the rain comes out of the ground. */
  readonly spring: number;
  /** Tiles that need water. */
  readonly fields: readonly number[];
  /** Tile that must stay dry. */
  readonly village: number;
}

/** Changes a tile, starts the rain, or lets the water run one step. */
export type WatershedAction =
  { readonly type: "raise" | "dig"; readonly cell: number } | { readonly type: "rain" | "flow" };

/** Position of a round. */
export interface WatershedState extends WatershedPuzzle {
  /** Heights at the start of the round. */
  readonly startHeights: readonly number[];
  /** Stones not used yet. */
  readonly stones: number;
  /** Planning, raining, or the water has come to rest. */
  readonly phase: "plan" | "rain" | "done";
  /** Tiles under water. */
  readonly wet: readonly number[];
  /** Tiles the water reached in the last step. */
  readonly front: readonly number[];
}

/** Direct neighbours per tile, worked out once. */
const BESIDE = range(TILES).map((cell) => neighbours(LAND, cell, ORTHOGONAL));

/** Direct neighbours of a tile. */
const beside = (cell: number): readonly number[] => BESIDE[cell] ?? [];

/** Next tiles of the water: every dry neighbour that is not higher. */
function nextFront(
  heights: readonly number[],
  wet: readonly number[],
  front: readonly number[],
): number[] {
  const next = front.flatMap((cell) =>
    beside(cell).filter(
      (other) => (heights[other] ?? 0) <= (heights[cell] ?? 0) && !wet.includes(other),
    ),
  );

  return [...new Set(next)];
}

/** Every tile the water reaches, step by step. */
export function stepsOf(heights: readonly number[], spring: number): number[][] {
  const steps = [[spring]];
  const wet = [spring];

  for (let front = steps[0] ?? []; front.length > 0; ) {
    front = nextFront(heights, wet, front);

    if (front.length > 0) steps.push(front);

    wet.push(...front);
  }

  return steps;
}

/** True when the rain waters every field and leaves the village dry. */
export function isSolved({ heights, spring, fields, village }: WatershedPuzzle): boolean {
  // The search for solutions asks this thousands of times, so it only marks tiles.
  const isWet = new Uint8Array(TILES);
  const queue = [spring];
  isWet[spring] = 1;

  for (let cell = queue.pop(); cell !== undefined; cell = queue.pop()) {
    for (const other of beside(cell)) {
      if (isWet[other] || (heights[other] as number) > (heights[cell] as number)) continue;

      if (other === village) return false;

      isWet[other] = 1;
      queue.push(other);
    }
  }

  return fields.every((field) => isWet[field]);
}

/** Tiles that cannot be changed. */
const fixedTiles = ({ spring, fields, village }: WatershedPuzzle): number[] => [
  spring,
  ...fields,
  village,
];

/** True when at most `stones` stones are enough to solve the land. */
export function isSolvableWith(puzzle: WatershedPuzzle, stones: number, from = 0): boolean {
  if (isSolved(puzzle)) return true;

  if (stones === 0) return false;

  const fixed = fixedTiles(puzzle);

  // The order of the stones does not matter, so later stones only try later tiles.
  for (let cell = from; cell < TILES; cell++) {
    if (fixed.includes(cell)) continue;

    for (const change of [-1, 1]) {
      const height = (puzzle.heights[cell] ?? 0) + change;

      if (height < 0 || height > MAX_HEIGHT) continue;

      const heights = withItem(puzzle.heights, cell, height);

      if (isSolvableWith({ ...puzzle, heights }, stones - 1, cell)) return true;
    }
  }

  return false;
}

/** Hills and valleys: random ground, smoothed and cut into levels of equal area. */
function randomHeights(randomInt: RandomInt): number[] {
  const rough = range(TILES).map(() => randomInt(1000));
  const smooth = rough.map((height, cell) => {
    const around = neighbours(LAND, cell, ALL_AROUND).map((other) => rough[other] ?? 0);
    const sum = around.reduce((total, other) => total + other, height * 2);

    return sum / (around.length + 2);
  });
  const ranking = range(TILES).toSorted((a, b) => (smooth[a] ?? 0) - (smooth[b] ?? 0));
  const heights = new Array<number>(TILES).fill(0);

  for (const [rank, cell] of ranking.entries()) {
    heights[cell] = Math.floor((rank * (MAX_HEIGHT + 1)) / TILES);
  }

  return heights;
}

/** Stones that turn the land of `create` into one that works. */
export type Solution = readonly Extract<WatershedAction, { cell: number }>[];

/** Picks one of `items`, or undefined when there are none. */
const pickOne = <T>(items: readonly T[], randomInt: RandomInt): T | undefined =>
  items.length ? items[randomInt(items.length)] : undefined;

/** A working land: every field gets water and the village lies dry behind a wall. */
function createWorking(randomInt: RandomInt): WatershedPuzzle | null {
  const heights = randomHeights(randomInt);
  const spring = pickOne(
    range(TILES).filter((cell) => heights[cell] === SPRING_HEIGHT),
    randomInt,
  );

  if (spring === undefined) return null;

  const fields = shuffle(stepsOf(heights, spring).slice(MIN_FIELD_DISTANCE).flat(), randomInt)
    .filter(
      (cell, index, all) => !all.slice(0, index).some((other) => beside(cell).includes(other)),
    )
    .slice(0, FIELD_COUNT);

  // Fields and village lie at the bottom: whatever water touches them reaches them.
  for (const field of fields) heights[field] = 0;

  const stream = stepsOf(heights, spring).flat();
  const isDry = (cell: number) => !stream.includes(cell);
  const village = pickOne(
    range(TILES).filter(
      (cell) =>
        isDry(cell) &&
        beside(cell).every(isDry) &&
        beside(cell).some((wall) => beside(wall).some((other) => !isDry(other))),
    ),
    randomInt,
  );

  if (
    fields.length < FIELD_COUNT ||
    village === undefined ||
    stream.length < STREAM.min ||
    stream.length > STREAM.max
  ) {
    return null;
  }

  heights[village] = 0;
  const land = { heights, spring, fields, village };

  return isSolved(land) ? land : null;
}

/** Without a stone the rain floods the village and leaves a field dry. */
function isInDanger({ heights, spring, fields, village }: WatershedPuzzle): boolean {
  const wet = stepsOf(heights, spring).flat();

  return wet.includes(village) && fields.some((field) => !wet.includes(field));
}

/** One attempt to make a puzzle; null when the land does not suit. */
function tryCreate(
  level: Level,
  randomInt: RandomInt,
): { puzzle: WatershedPuzzle; solution: Solution } | null {
  const working = createWorking(randomInt);

  if (!working) return null;

  const stream = stepsOf(working.heights, working.spring).flat();
  const heights = [...working.heights];
  const fixed = fixedTiles(working);
  // One level is all that keeps the water from running over these tiles into the village.
  const walls = beside(working.village).filter(
    (wall) =>
      !fixed.includes(wall) &&
      beside(wall).some(
        (other) => stream.includes(other) && (heights[other] ?? 0) === (heights[wall] ?? 0) - 1,
      ),
  );
  const gap = pickOne(walls, randomInt);

  if (gap === undefined) return null;

  // Spoils the working land: a gap in the wall and dams in the stream. The opposite repairs it.
  const dams = shuffle(
    stream.filter((cell) => !fixed.includes(cell)),
    randomInt,
  ).slice(0, LEVELS[level] - 1 + randomInt(STONES - LEVELS[level] + 1));
  heights[gap] = (heights[gap] ?? 0) - 1;

  for (const cell of dams) heights[cell] = (heights[cell] ?? 0) + 1;

  const puzzle = { ...working, heights };
  const solution: Solution = [
    { type: "raise", cell: gap },
    ...dams.map((cell) => ({ type: "dig" as const, cell })),
  ];

  return isInDanger(puzzle) && !isSolvableWith(puzzle, LEVELS[level] - 1)
    ? { puzzle, solution }
    : null;
}

/** Makes land that the given stones can repair, but that needs as many as the level says. */
export function create(
  level: Level,
  randomInt: RandomInt,
): { puzzle: WatershedPuzzle; solution: Solution } {
  let made = tryCreate(level, randomInt);

  while (!made) made = tryCreate(level, randomInt);

  return made;
}

/** True for stored land. */
export function isPuzzle(value: unknown): value is WatershedPuzzle {
  return (
    isObject(value) &&
    Array.isArray(value.heights) &&
    value.heights.length === TILES &&
    value.heights.every((height) => isInt(height, 0, MAX_HEIGHT)) &&
    Array.isArray(value.fields) &&
    value.fields.length === FIELD_COUNT &&
    isIndexList([value.spring, ...value.fields, value.village], TILES) &&
    [...value.fields, value.village].every((cell) => (value.heights as number[])[cell] === 0)
  );
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is WatershedAction {
  if (!isObject(value)) return false;

  return isOneOf(value.type, ["rain", "flow"])
    ? true
    : isOneOf(value.type, ["raise", "dig"]) && isInt(value.cell, 0, TILES - 1);
}

/** Untouched land. */
export const start = ({ heights, spring, fields, village }: WatershedPuzzle): WatershedState => ({
  heights,
  startHeights: heights,
  spring,
  fields,
  village,
  stones: STONES,
  phase: "plan",
  wet: [],
  front: [],
});

/** Plans while it is dry, then lets the water run. */
export function apply(state: WatershedState, action: WatershedAction): WatershedState | null {
  const { heights, spring, stones, phase, wet, front } = state;

  switch (action.type) {
    case "raise":
    case "dig": {
      const height = (heights[action.cell] ?? 0) + (action.type === "raise" ? 1 : -1);
      const isPossible =
        phase === "plan" &&
        stones > 0 &&
        !fixedTiles(state).includes(action.cell) &&
        height >= 0 &&
        height <= MAX_HEIGHT;

      return isPossible
        ? { ...state, heights: withItem(heights, action.cell, height), stones: stones - 1 }
        : null;
    }
    case "rain":
      return phase === "plan" ? { ...state, phase: "rain", wet: [spring], front: [spring] } : null;
    case "flow": {
      if (phase !== "rain" || wet.includes(state.village)) return null;

      const next = nextFront(heights, wet, front);

      return {
        ...state,
        phase: next.length > 0 ? "rain" : "done",
        wet: [...wet, ...next],
        front: next,
      };
    }
  }
}

/** Fields that have water. */
export const wateredCount = ({ fields, wet }: WatershedState): number =>
  fields.filter((field) => wet.includes(field)).length;

/** Lost as soon as the village is flooded; otherwise decided when the water rests. */
export function outcome(state: WatershedState): Outcome | null {
  if (state.wet.includes(state.village)) return "lost";

  if (state.phase !== "done") return null;

  return wateredCount(state) === FIELD_COUNT ? "won" : "lost";
}
