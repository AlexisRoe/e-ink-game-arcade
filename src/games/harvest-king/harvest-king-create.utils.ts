import { range } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";
import {
  apply,
  FEAST_COST,
  type HarvestKingPuzzle,
  type HarvestKingState,
  type Kingdom,
  LEVELS,
  type Level,
  MASONS_PER_WALL,
  outcome,
  type Plan,
  randomYears,
  reportOf,
  start,
  YEARS,
  type Year,
} from "./harvest-king.utils";

/** Kingdoms the search goes on with after every year. */
const BEAM = 60;

/** Worth of what a kingdom has, in work on the cathedral. */
const WORTH = { person: 0.62, grain: 0.35, wall: 0.45 } as const;

/** A kingdom with the plans that led to it. */
interface Way {
  /** The kingdom. */
  readonly kingdom: Kingdom;
  /** One plan per year. */
  readonly plans: readonly Plan[];
}

/** Every plan worth a thought. */
function plansOf({ people, walls }: Kingdom, { raid }: Year): Plan[] {
  const plans: Plan[] = [];

  for (let masons = 0; masons <= people; masons += MASONS_PER_WALL) {
    const needed = Math.max(0, raid - walls - masons / MASONS_PER_WALL);

    for (let guards = 0; guards <= Math.min(needed, people - masons); guards++) {
      for (let farmers = 0; farmers <= people - masons - guards; farmers++) {
        plans.push(
          { farmers, guards, masons, hasFeast: false },
          { farmers, guards, masons, hasFeast: true },
        );
      }
    }
  }

  return plans;
}

/** Looks for the plans that build the largest cathedral. */
export function bestWay(years: readonly Year[], begin: Kingdom): Way {
  let ways: Way[] = [{ kingdom: begin, plans: [] }];

  for (const [index, year] of years.entries()) {
    const left = years.length - index - 1;
    const raids = years.slice(index + 1).filter(({ raid }) => raid > 0).length;
    const worth = ({ people, grain, walls, work }: Kingdom) =>
      work +
      WORTH.person * people * left +
      WORTH.grain * Math.min(grain, people * left) +
      WORTH.wall * walls * raids;
    const best = new Map<string, Way>();

    for (const { kingdom, plans } of ways) {
      for (const plan of plansOf(kingdom, year)) {
        const report = reportOf(kingdom, year, plan);

        // A good king does not let anybody go hungry, not even in the last year.
        if (!report || report.starved > 0 || report.after.people === 0) continue;

        const { after } = report;

        const key = `${after.people},${after.grain},${after.walls}`;

        if ((best.get(key)?.kingdom.work ?? -1) < after.work) {
          best.set(key, { kingdom: after, plans: [...plans, plan] });
        }
      }
    }

    ways = [...best.values()]
      .map((way) => ({ way, value: worth(way.kingdom) }))
      .toSorted((a, b) => b.value - a.value)
      .slice(0, BEAM)
      .map(({ way }) => way);
  }

  return ways.reduce((a, b) => (b.kingdom.work > a.kingdom.work ? b : a));
}

/**
 * Rules without looking ahead: enough guards for the raid of the year, a fixed number of
 * farmers, and feasts when there is plenty of grain or never.
 */
export function ruleSimply(
  puzzle: HarvestKingPuzzle,
  farmers: number,
  hasFeasts: boolean,
): HarvestKingState {
  let state = start(puzzle);

  while (!outcome(state)) {
    const year = state.years[state.year] as Year;
    const guards = Math.min(state.people, Math.max(0, year.raid - state.walls));
    const plan = {
      farmers: Math.min(farmers, state.people - guards),
      guards,
      masons: 0,
      hasFeast: false,
    };
    const grain = reportOf(state, year, plan)?.after.grain ?? 0;
    const hasFeast = hasFeasts && grain >= FEAST_COST + state.people;
    state = apply(state, { ...plan, hasFeast }) as HarvestKingState;
  }

  return state;
}

/** Draws almanacs until the cathedral needs a plan; on the easy level any will do. */
export function create(level: Level, sight: number, randomInt: RandomInt): HarvestKingPuzzle {
  while (true) {
    const years = randomYears(randomInt);
    const begin = start({ years, sight, target: 1, solution: [] });
    const { kingdom, plans } = bestWay(years, begin);
    const puzzle = {
      years,
      sight,
      target: Math.floor(kingdom.work * LEVELS[level]),
      solution: plans,
    };
    const isTooSimple = [false, true].some((hasFeasts) =>
      range(YEARS).some((farmers) => outcome(ruleSimply(puzzle, farmers, hasFeasts)) === "won"),
    );

    if (level === "easy" || !isTooSimple) return puzzle;
  }
}
