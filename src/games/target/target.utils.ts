import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** The four operators as they are shown. */
export const OPERATORS = ["+", "−", "×", "÷"] as const;

/** An operator. */
export type Operator = (typeof OPERATORS)[number];

/** Targets per round. */
export const TARGETS = 5;

/** Best score, and what a hint costs. */
const SCORE = { best: 100, hint: 10 } as const;

/** Largest number that can come up, so that numbers stay readable. */
const LARGEST = 9999;

/** Small tiles go from 1 to this number. */
const SMALL = 10;

/** What a level of difficulty is made of. */
interface LevelSetup {
  /** Tiles per target when some may be left over. */
  readonly tiles: number;
  /** Calculations the shortest way needs then. */
  readonly steps: number;
  /** Tiles per target when all of them must be used. */
  readonly allTiles: number;
  /** Larger tiles, one or more of which are in every set. */
  readonly large: readonly number[];
  /** Number of large tiles. */
  readonly largeCount: number;
  /** Lowest and highest target. */
  readonly range: readonly [number, number];
}

/** All levels of difficulty. */
export const LEVELS = {
  easy: { tiles: 4, steps: 2, allTiles: 3, large: [], largeCount: 0, range: [11, 100] },
  normal: {
    tiles: 5,
    steps: 3,
    allTiles: 4,
    large: [12, 15, 20, 25],
    largeCount: 1,
    range: [21, 300],
  },
  hard: {
    tiles: 6,
    steps: 4,
    allTiles: 5,
    large: [25, 50, 75, 100],
    largeCount: 2,
    range: [101, 999],
  },
} as const satisfies Record<string, LevelSetup>;

/** Level of difficulty. */
export type Level = keyof typeof LEVELS;

/** Combines two tiles, which are places in the list of tiles. */
export interface Step {
  /** First tile. */
  readonly a: number;
  /** Operator. */
  readonly operator: Operator;
  /** Second tile; the result takes its place. */
  readonly b: number;
}

/** One target with its tiles. */
export interface Task {
  /** Number to reach. */
  readonly target: number;
  /** Numbers to reach it with. */
  readonly tiles: readonly number[];
  /** One way to do it. */
  readonly solution: readonly Step[];
}

/** The targets of a round. */
export interface TargetPuzzle {
  /** Every tile must be used. */
  readonly mustUseAll: boolean;
  /** The targets in order. */
  readonly tasks: readonly Task[];
}

/** Calculates, puts the tiles of this target back, or asks for the next step. */
export type TargetAction =
  ({ readonly type: "combine" } & Step) | { readonly type: "reset" } | { readonly type: "hint" };

/** Position of a round. */
export interface TargetState extends TargetPuzzle {
  /** Number of targets reached. */
  readonly reached: number;
  /** Tiles of this target; used ones are null. */
  readonly tiles: readonly (number | null)[];
  /** Calculations for this target. */
  readonly log: readonly string[];
  /** The last calculation of the target before, or null. */
  readonly before: string | null;
  /** Answer to the last question for a hint, or null. */
  readonly hint: string | null;
  /** Hints used. */
  readonly hints: number;
  /** Calculations made in the round. */
  readonly moves: number;
}

/** Result of a calculation, or null when it is not a whole number above zero. */
export function calculate(a: number, operator: Operator, b: number): number | null {
  const result = { "+": a + b, "−": a - b, "×": a * b, "÷": a / b }[operator];

  return isInt(result, 1, LARGEST) ? result : null;
}

/** Says why a calculation is not allowed. */
export function refusal(a: number, operator: Operator, b: number): string {
  const text = `${a} ${operator} ${b}`;

  if (operator === "−") return `${text} is not above zero.`;

  return operator === "÷" ? `${text} is not a whole number.` : `${text} is too large.`;
}

/** Tiles after a step, or null when it is not allowed. */
export function combined(
  tiles: readonly (number | null)[],
  { a, operator, b }: Step,
): (number | null)[] | null {
  const [first, second] = [tiles[a] ?? null, tiles[b] ?? null];

  if (a === b || first === null || second === null) return null;

  const result = calculate(first, operator, second);

  if (result === null) return null;

  return tiles.map((tile, place) => (place === b ? result : place === a ? null : tile));
}

/** True when the tiles show the target. */
export function isReached(
  tiles: readonly (number | null)[],
  target: number,
  mustUseAll: boolean,
): boolean {
  return (
    tiles.includes(target) && (!mustUseAll || tiles.filter((tile) => tile !== null).length === 1)
  );
}

/** Every useful step; the order of the tiles only matters for − and ÷. */
function stepsOf(tiles: readonly (number | null)[]): Step[] {
  const steps: Step[] = [];

  for (const [a, first] of tiles.entries()) {
    if (first === null) continue;

    for (const [b, second] of tiles.entries()) {
      if (second === null || a === b) continue;

      if (a < b) steps.push({ a, operator: "+", b }, { a, operator: "×", b });

      if (first > second) steps.push({ a, operator: "−", b });

      if (second > 1 && first % second === 0) steps.push({ a, operator: "÷", b });
    }
  }

  return steps;
}

/** The first way with at most `limit` steps, or null when there is none. */
function findWay(
  tiles: readonly (number | null)[],
  target: number,
  mustUseAll: boolean,
  limit: number,
): Step[] | null {
  if (isReached(tiles, target, mustUseAll)) return [];

  if (limit === 0) return null;

  for (const step of stepsOf(tiles)) {
    const next = combined(tiles, step);
    const rest = next && findWay(next, target, mustUseAll, limit - 1);

    if (rest) return [step, ...rest];
  }

  return null;
}

/** The shortest way with at most `limit` steps, or null when there is none. */
export function shortestWay(
  tiles: readonly (number | null)[],
  target: number,
  mustUseAll: boolean,
  limit = tiles.filter((tile) => tile !== null).length - 1,
): Step[] | null {
  for (let steps = mustUseAll ? limit : 0; steps <= limit; steps++) {
    const way = findWay(tiles, target, mustUseAll, steps);

    if (way) return way;
  }

  return null;
}

/** One attempt at a target; null when it is too easy or out of range. */
function tryTask(level: Level, mustUseAll: boolean, randomInt: RandomInt): Task | null {
  const { tiles: some, steps, allTiles, large, largeCount, range } = LEVELS[level] as LevelSetup;
  const count = mustUseAll ? allTiles : some;
  const small = Array.from({ length: count - largeCount }, () => 1 + randomInt(SMALL));
  const tiles = shuffle([...shuffle(large, randomInt).slice(0, largeCount), ...small], randomInt);
  const solution: Step[] = [];
  let now: readonly (number | null)[] = tiles;

  for (let step = mustUseAll ? count - 1 : steps; step > 0; step--) {
    // Multiplying by one or undoing a step would only make the way longer.
    const useful = stepsOf(now).filter(({ a, operator, b }) => {
      const result = calculate(now[a] as number, operator, now[b] as number);

      return result !== null && result !== now[a] && result !== now[b];
    });
    // The operator is drawn first: there are always more ways to add than to divide.
    const operators = OPERATORS.filter((one) => useful.some(({ operator }) => operator === one));
    const operator = operators[randomInt(Math.max(1, operators.length))];
    const choices = useful.filter((one) => one.operator === operator);
    const choice = choices[randomInt(Math.max(1, choices.length))];

    if (!choice) return null;

    solution.push(choice);
    now = combined(now, choice) as (number | null)[];
  }

  const target = now[solution.at(-1)?.b ?? 0] as number;
  const isFair =
    target >= range[0] &&
    target <= range[1] &&
    !tiles.includes(target) &&
    (mustUseAll || shortestWay(tiles, target, false, steps - 1) === null);

  return isFair ? { target, tiles, solution } : null;
}

/** Makes a round of different targets that can all be reached. */
export function create(level: Level, mustUseAll: boolean, randomInt: RandomInt): TargetPuzzle {
  const tasks: Task[] = [];

  while (tasks.length < TARGETS) {
    const task = tryTask(level, mustUseAll, randomInt);

    if (task && !tasks.some(({ target }) => target === task.target)) tasks.push(task);
  }

  return { mustUseAll, tasks };
}

/** True for a well-formed step. */
function isStep(value: unknown): value is Step {
  const isPlace = (place: unknown) => isInt(place, 0, LEVELS.hard.tiles - 1);

  return (
    isObject(value) && isPlace(value.a) && isPlace(value.b) && isOneOf(value.operator, OPERATORS)
  );
}

/** True for a stored target whose solution is right. */
function isTask(value: unknown, mustUseAll: boolean): value is Task {
  if (
    !isObject(value) ||
    !isInt(value.target, 1, LARGEST) ||
    !Array.isArray(value.tiles) ||
    !value.tiles.every((tile) => isInt(tile, 1, LARGEST)) ||
    !Array.isArray(value.solution) ||
    !value.solution.every(isStep)
  ) {
    return false;
  }

  const end = value.solution.reduce<(number | null)[] | null>(
    (tiles, step) => tiles && combined(tiles, step),
    value.tiles,
  );

  return (
    !value.tiles.includes(value.target) && end !== null && isReached(end, value.target, mustUseAll)
  );
}

/** True for a stored round whose targets can all be reached. */
export function isPuzzle(value: unknown): value is TargetPuzzle {
  if (!isObject(value) || typeof value.mustUseAll !== "boolean" || !Array.isArray(value.tasks)) {
    return false;
  }

  const { mustUseAll, tasks } = value;

  return tasks.length === TARGETS && tasks.every((task) => isTask(task, mustUseAll));
}

/** True for a well-formed action. */
export const isAction = (value: unknown): value is TargetAction =>
  isObject(value) &&
  (isOneOf(value.type, ["reset", "hint"]) || (value.type === "combine" && isStep(value)));

/** The first target with all its tiles. */
export const start = ({ mustUseAll, tasks }: TargetPuzzle): TargetState => ({
  mustUseAll,
  tasks,
  reached: 0,
  tiles: tasks[0]?.tiles ?? [],
  log: [],
  before: null,
  hint: null,
  hints: 0,
  moves: 0,
});

/** Won when all targets are reached; there is no way to lose. */
export const outcome = ({ reached }: TargetState): Outcome | null =>
  reached === TARGETS ? "won" : null;

/** The next step from here in words. */
function hintFor({ tasks, reached, tiles, log, mustUseAll }: TargetState): string {
  const task = tasks[reached] as Task;
  const way = log.length === 0 ? task.solution : shortestWay(tiles, task.target, mustUseAll);
  const next = way?.[0];

  return next
    ? `Try ${tiles[next.a]} ${next.operator} ${tiles[next.b]}.`
    : "There is no way from here. Put the tiles back.";
}

/** Calculates, puts the tiles back, or gives a hint. */
export function apply(state: TargetState, action: TargetAction): TargetState | null {
  const { tasks, reached, tiles, log, mustUseAll } = state;
  const task = tasks[reached];

  if (!task) return null;

  if (action.type === "reset") {
    return log.length === 0 ? null : { ...state, tiles: task.tiles, log: [], hint: null };
  }

  if (action.type === "hint") {
    // The same question again would only cost points.
    return state.hint ? null : { ...state, hint: hintFor(state), hints: state.hints + 1 };
  }

  const next = combined(tiles, action);

  if (!next) return null;

  const { a, operator, b } = action;
  const text = `${tiles[a]} ${operator} ${tiles[b]} = ${next[b]}`;
  const moved = { ...state, hint: null, moves: state.moves + 1 };

  return isReached(next, task.target, mustUseAll)
    ? {
        ...moved,
        reached: reached + 1,
        tiles: tasks[reached + 1]?.tiles ?? next,
        log: [],
        before: text,
      }
    : { ...moved, tiles: next, log: [...log, text] };
}

/** Points: 100 without a hint. */
export const score = ({ hints }: TargetState): number =>
  Math.max(0, SCORE.best - SCORE.hint * hints);
