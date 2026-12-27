import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import type { RandomInt } from "@/utils/random.utils";

/** Years of a reign. */
export const YEARS = 10;

/** What the king starts with. */
const START = { people: 10, grain: 12, walls: 0 } as const;

/** Masons who build one wall in a year. */
export const MASONS_PER_WALL = 3;

/** Grain a feast costs; it brings one more person. */
export const FEAST_COST = 5;

/** Smallest and largest harvest per farmer. */
const HARVEST = { min: 1, max: 4 } as const;

/** Raids come in one of `chance` years on average, but not in the first one. */
const RAID = { min: 2, max: 8, chance: 2 } as const;

/** Part of the best cathedral found that must be built, per level of difficulty. */
export const LEVELS = { easy: 0.6, normal: 0.75, hard: 0.9 } as const;

/** Level of difficulty. */
export type Level = keyof typeof LEVELS;

/** Years of the almanac that can be seen, as offered in the options. */
export const SIGHTS = [10, 3] as const;

/** What the people do in a year. Everybody else builds the cathedral. */
export interface Plan {
  /** People in the fields. */
  readonly farmers: number;
  /** People who fight a raid. */
  readonly guards: number;
  /** People who build walls. */
  readonly masons: number;
  /** Hold a feast after the harvest. */
  readonly hasFeast: boolean;
}

/** What a year brings. */
export interface Year {
  /** Grain per farmer. */
  readonly harvest: number;
  /** Strength of the raid; 0 for none. */
  readonly raid: number;
}

/** A reign. */
export interface HarvestKingPuzzle {
  /** The almanac. */
  readonly years: readonly Year[];
  /** Years of the almanac that can be seen, starting with the current one. */
  readonly sight: number;
  /** Work the cathedral needs. */
  readonly target: number;
  /** Plans that finish it in time. */
  readonly solution: readonly Plan[];
}

/** What the kingdom has. */
export interface Kingdom {
  /** People. */
  readonly people: number;
  /** Grain in the barn. */
  readonly grain: number;
  /** Walls; each keeps one raider out in every raid. */
  readonly walls: number;
  /** Work done on the cathedral. */
  readonly work: number;
}

/** Position of a round. */
export interface HarvestKingState extends HarvestKingPuzzle, Kingdom {
  /** Years that are over. */
  readonly year: number;
  /** The plan of the last year, or null. */
  readonly last: Plan | null;
}

/** Everything that happens in a year. */
export interface Report {
  /** The kingdom afterwards. */
  readonly after: Kingdom;
  /** Grain from the fields. */
  readonly harvested: number;
  /** New walls. */
  readonly newWalls: number;
  /** People lost in the raid. */
  readonly raided: number;
  /** People lost to hunger. */
  readonly starved: number;
  /** Work on the cathedral. */
  readonly built: number;
}

/** Works out a year, or null when the plan is not possible. */
export function reportOf(kingdom: Kingdom, { harvest, raid }: Year, plan: Plan): Report | null {
  const { farmers, guards, masons, hasFeast } = plan;
  const built = kingdom.people - farmers - guards - masons;

  if (built < 0) return null;

  const newWalls = Math.floor(masons / MASONS_PER_WALL);
  const walls = kingdom.walls + newWalls;
  const raided = Math.min(kingdom.people, Math.max(0, raid - walls - guards));
  const harvested = farmers * harvest;
  const alive = kingdom.people - raided;
  const rest = kingdom.grain + harvested - alive;
  const starved = Math.max(0, -rest);

  if (hasFeast && rest < FEAST_COST) return null;

  return {
    harvested,
    newWalls,
    raided,
    starved,
    built,
    after: {
      people: alive - starved + Number(hasFeast),
      grain: Math.max(0, rest) - (hasFeast ? FEAST_COST : 0),
      walls,
      work: kingdom.work + built,
    },
  };
}

/** The first year. */
export const start = ({ years, sight, target, solution }: HarvestKingPuzzle): HarvestKingState => ({
  years,
  sight,
  target,
  solution,
  ...START,
  work: 0,
  year: 0,
  last: null,
});

/** Won with the cathedral, lost when the time is over or nobody is left. */
export function outcome({ work, target, year, people }: HarvestKingState): Outcome | null {
  if (work >= target) return "won";

  return year >= YEARS || people === 0 ? "lost" : null;
}

/** Lets a year pass. */
export function apply(state: HarvestKingState, plan: Plan): HarvestKingState | null {
  const year = state.years[state.year];

  if (!year || outcome(state)) return null;

  const report = reportOf(state, year, plan);

  return report && { ...state, ...report.after, year: state.year + 1, last: plan };
}

/** True for a well-formed plan. */
export function isPlan(value: unknown): value is Plan {
  const isGroup = (count: unknown) => isInt(count, 0, Number.MAX_SAFE_INTEGER);

  return (
    isObject(value) &&
    isGroup(value.farmers) &&
    isGroup(value.guards) &&
    isGroup(value.masons) &&
    typeof value.hasFeast === "boolean"
  );
}

/** True for a stored reign whose solution finishes the cathedral. */
export function isPuzzle(value: unknown): value is HarvestKingPuzzle {
  if (
    !isObject(value) ||
    !isOneOf(value.sight, SIGHTS) ||
    !isInt(value.target, 1, Number.MAX_SAFE_INTEGER) ||
    !Array.isArray(value.years) ||
    value.years.length !== YEARS ||
    !value.years.every(
      (year) =>
        isObject(year) &&
        isInt(year.harvest, HARVEST.min, HARVEST.max) &&
        isInt(year.raid, 0, RAID.max),
    ) ||
    !Array.isArray(value.solution) ||
    !value.solution.every(isPlan)
  ) {
    return false;
  }

  const puzzle = value as unknown as HarvestKingPuzzle;
  const end = puzzle.solution.reduce<HarvestKingState | null>(
    (state, plan) => state && (outcome(state) ? state : apply(state, plan)),
    start(puzzle),
  );

  return end !== null && outcome(end) === "won";
}

/** Draws the almanac. */
export const randomYears = (randomInt: RandomInt): Year[] =>
  Array.from({ length: YEARS }, (_, index) => ({
    harvest: HARVEST.min + randomInt(HARVEST.max - HARVEST.min + 1),
    raid:
      index > 0 && randomInt(RAID.chance) === 0 ? RAID.min + randomInt(RAID.max - RAID.min + 1) : 0,
  }));
