import { BUILDINGS, type Building, ROOMS } from "@/games/dungeon-master/dungeon.constants";
import type { DungeonAction, DungeonPuzzle } from "@/games/dungeon-master/dungeon.types";
import { obstacle, outcome, start } from "@/games/dungeon-master/dungeon.utils";
import { autoPlay } from "@/games/dungeon-master/dungeon-create.utils";
import { besides, distancesTo, withGround } from "@/games/dungeon-master/dungeon-map.utils";
import { isAllowed, puzzleOf } from "@/games/dungeon-master/dungeon-scenarios.utils";
import { range } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";
import { type Plan, playRound } from "./dungeon-balance.utils";
import { seededRandom } from "./random.utils";

/** Letters of the actions in a stored solution. */
const LETTERS = {
  open: "o",
  close: "c",
  finish: "w",
  step: ".",
  dig: "d",
  fill: "f",
  improve: "i",
  remove: "r",
  bolt: "l",
  ransom: "g",
  trade: "t",
  sacrifice: "a",
  build: "b",
} as const satisfies Record<DungeonAction["type"], string>;

/** Writes actions as a short text; steps in a row become one word with their number. */
export function encode(actions: readonly DungeonAction[]): string {
  const words: string[] = [];
  let steps = 0;
  const flush = () => {
    if (steps > 0) words.push(`${LETTERS.step}${steps}`);

    steps = 0;
  };

  for (const action of actions) {
    if (action.type === "step") {
      steps++;
      continue;
    }

    flush();
    const cell = "cell" in action ? action.cell : "";
    words.push(`${LETTERS[action.type]}${cell}${action.type === "build" ? `:${action.kind}` : ""}`);
  }

  flush();

  return words.join(" ");
}

/** Reads what {@link encode} wrote. */
export const decode = (text: string): DungeonAction[] =>
  text.split(" ").flatMap((word): DungeonAction[] => {
    const type = (Object.keys(LETTERS) as DungeonAction["type"][]).find(
      (name) => LETTERS[name] === word[0],
    );
    const [first = "", kind] = word.slice(1).split(":");

    if (type === "step") return range(Number(first)).map(() => ({ type }));

    return [
      { type, ...(first && { cell: Number(first) }), ...(kind && { kind }) } as DungeonAction,
    ];
  });

/** What a scenario is about: one of these buildings, or work on the mountain before the first wave. */
const IDEAS: Readonly<Record<string, readonly (Building | Prelude["name"])[]>> = {
  "first-night": ["goblin", "orc"],
  "long-hall": ["ballista"],
  "buried-gifts": ["finds"],
  "smoke-and-steel": ["vent", "workshop"],
  "open-cavern": ["maze"],
  "two-roads": ["closed"],
  "bone-choir": ["bomber", "altar"],
  "kings-visit": ["prison", "bomber"],
};

/** Digs the shortest way to some of the finds, the closest one first. */
function digFinds(puzzle: DungeonPuzzle, count: number): DungeonAction[] {
  const actions: DungeonAction[] = [];
  let { grounds } = puzzle;

  for (const { cell } of puzzle.finds.slice(0, count)) {
    // As if everything but granite was floor.
    const open = grounds.map((ground) => (ground === "granite" ? "granite" : "floor"));
    const steps = distancesTo({ grounds: open, throne: puzzle.throne }, cell);
    let [at] = range(grounds.length)
      .filter((tile) => grounds[tile] === "floor" && tile !== puzzle.throne)
      .sort((a, b) => (steps[a] ?? 0) - (steps[b] ?? 0));

    while (at !== undefined && at !== cell) {
      const here: number = at;
      at = besides(here).find((next) => (steps[next] ?? 0) < (steps[here] ?? 0));

      if (at === undefined) break;

      if (grounds[at] !== "floor") actions.push({ type: "dig", cell: at });

      grounds = withGround(grounds, at, "floor");
    }
  }

  return actions;
}

/** Fills tiles one by one, each time the one that makes the way to the throne the longest. */
function maze(puzzle: DungeonPuzzle, count: number): DungeonAction[] {
  const actions: DungeonAction[] = [];
  let state = start(puzzle);
  const lengthOf = (grounds: DungeonPuzzle["grounds"]) =>
    distancesTo({ ...puzzle, grounds }, puzzle.throne)[puzzle.entrance] ?? 0;

  // Two tiles at a time: a single one is mostly just walked around.
  for (let filled = 0; filled < count; filled += 2) {
    const free = range(state.grounds.length).filter(
      (cell) => !obstacle(state, { type: "fill", cell }),
    );
    let best: readonly number[] = [];
    let longest = lengthOf(state.grounds);

    for (const a of free) {
      const once = withGround(state.grounds, a, "rock");

      for (const b of free) {
        if (b <= a) continue;

        const length = lengthOf(withGround(once, b, "rock"));

        if (Number.isFinite(length) && length > longest) {
          best = [a, b];
          longest = length;
        }
      }
    }

    for (const cell of best) {
      actions.push({ type: "fill", cell });
      state = { ...state, grounds: withGround(state.grounds, cell, "rock") };
    }

    if (best.length === 0) break;
  }

  return actions;
}

/** Some different members of a list. */
const some = <Item>(items: readonly Item[], count: number, randomInt: RandomInt): Item[] =>
  range(count).flatMap(() => items[randomInt(items.length)] ?? []);

/** Work on the mountain a plan starts with. */
interface Prelude {
  readonly name: "none" | "finds" | "maze" | "closed";
  readonly actions: readonly DungeonAction[];
}

/** One in so many plans weighs everything like a good player. */
const MIXED_IN = 3;

/** A plan drawn at random from what a scenario allows. */
function drawPlan(allowed: readonly Building[], randomInt: RandomInt): Plan {
  const fighters = allowed.filter((kind) => !(ROOMS as readonly Building[]).includes(kind));

  return {
    kinds:
      randomInt(MIXED_IN) === 0
        ? "mixed"
        : [...new Set(some(fighters, 1 + randomInt(4), randomInt))],
    without: [],
    extras: some(allowed, randomInt(4), randomInt),
    extrasFrom: randomInt(4),
    isCareful: false,
  };
}

/** What the search found out about a scenario. */
export interface ScenarioReport {
  readonly id: string;
  /** The simple plan of the game wins it. */
  readonly isSimple: boolean;
  /** Plans that follow the idea, and how many of them won. */
  readonly withIdea: readonly [won: number, played: number];
  /** The same for all others. */
  readonly without: readonly [won: number, played: number];
  /** Waves beaten by the plan in the middle. */
  readonly median: number;
  /** The shortest solution that follows the idea, or null. */
  readonly solution: string | null;
}

/** Plays random plans in a scenario. The same numbers always give the same report. */
export function explore(id: string, count: number): ScenarioReport {
  const puzzle = puzzleOf(id);

  if (!puzzle) throw new Error(`Unknown scenario: ${id}`);

  const allowed = BUILDINGS.filter((kind) => isAllowed(puzzle, kind));
  const preludes: Prelude[] = [{ name: "none", actions: [] }];

  for (const finds of range(puzzle.finds.length)) {
    preludes.push({ name: "finds", actions: digFinds(puzzle, finds + 1) });
  }

  if (puzzle.shape === "fork") {
    // Every plan starts by closing a road, unless something else was done before.
    const side = range(puzzle.grounds.length).find(
      (cell) => !obstacle(start(puzzle), { type: "dig", cell }),
    );
    preludes[0] = { name: "closed", actions: [] };

    if (side !== undefined) {
      preludes.push({ name: "none", actions: [{ type: "dig", cell: side }] });
    }
  }

  if (puzzle.shape === "cavern") {
    for (const filled of [2, 4, 6, 8]) {
      preludes.push({ name: "maze", actions: maze(puzzle, filled) });
    }
  }

  const randomInt = seededRandom(1);
  const won = { with: 0, without: 0 };
  const played = { with: 0, without: 0 };
  const beaten: number[] = [];
  let solution: string | null = null;

  for (let number = 0; number < count; number++) {
    const plan = drawPlan(allowed, randomInt);
    const prelude = preludes[randomInt(preludes.length)] ?? { name: "none", actions: [] };
    const actions: DungeonAction[] = [];
    const report = playRound(puzzle, plan, Number.POSITIVE_INFINITY, prelude.actions, (action) =>
      actions.push(action),
    );
    const used = new Set<string>([
      prelude.name,
      ...actions.flatMap((action) => (action.type === "build" ? [action.kind] : [])),
    ]);
    const side = IDEAS[id]?.some((idea) => used.has(idea)) ? "with" : "without";
    played[side]++;
    beaten.push(report.beaten);

    if (!report.isWon) continue;

    won[side]++;

    if (side === "with") {
      const text = encode(actions);

      if (solution === null || text.length < solution.length) solution = text;
    }
  }

  return {
    id,
    isSimple: outcome(autoPlay(puzzle).end) === "won",
    withIdea: [won.with, played.with],
    without: [won.without, played.without],
    median: beaten.toSorted((a, b) => a - b)[Math.floor(count / 2)] ?? 0,
    solution,
  };
}
