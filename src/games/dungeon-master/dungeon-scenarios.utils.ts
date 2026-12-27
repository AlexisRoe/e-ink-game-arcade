import { type Building, CHESTS, type FindKind, LIFE, RULES } from "./dungeon.constants";
import type { DungeonPuzzle, DungeonState, Find, Ground } from "./dungeon.types";
import { type Goal, SCENARIOS, type Scenario } from "./dungeon-scenarios.constants";

/** What the signs of a map stand for; every other sign is floor or something hidden in the rock. */
const GROUNDS: Readonly<Record<string, Ground>> = { "#": "rock", G: "granite", $: "vein" };

/** Signs of what is hidden in the rock. */
const FINDS: Readonly<Record<string, FindKind>> = { x: "trap", s: "scroll", v: "voucher" };

/** Every scenario draws the same spells and mines each time, so that a plan can be repeated. */
const SEED = 1;

/** The scenario of a round, or null in an ordinary one. */
export const scenarioOf = ({
  scenario,
}: Partial<Pick<DungeonPuzzle, "scenario">>): Scenario | null =>
  (scenario && Object.hasOwn(SCENARIOS, scenario) && SCENARIOS[scenario]) || null;

/** The mountain of a scenario with everything that is fixed for it; null for an unknown id. */
export function puzzleOf(id: string): DungeonPuzzle | null {
  const scenario = scenarioOf({ scenario: id });

  if (!scenario) return null;

  const signs = [...scenario.map.join("")];
  const { level, master, shape } = scenario;

  return {
    rules: RULES,
    level,
    // The waves of the scenario count instead.
    length: "12",
    shape,
    master,
    scenario: id,
    grounds: signs.map((sign) => (FINDS[sign] ? "rock" : (GROUNDS[sign] ?? "floor"))),
    entrance: signs.indexOf("E"),
    treasure: signs.indexOf("T"),
    throne: signs.indexOf("M"),
    seed: SEED,
    finds: signs.flatMap((sign, cell): Find[] => {
      const kind = FINDS[sign];

      return kind ? [{ cell, kind }] : [];
    }),
  };
}

/** True for an ordinary round, and for a scenario exactly as it is written. */
export function matchesScenario(puzzle: DungeonPuzzle): boolean {
  if (puzzle.scenario === null) return true;

  const written = puzzleOf(puzzle.scenario);

  return (
    written !== null &&
    Object.entries(written).every(
      ([key, value]) =>
        JSON.stringify(puzzle[key as keyof DungeonPuzzle]) === JSON.stringify(value),
    )
  );
}

/** True when a building may be used in this round. */
export const isAllowed = (state: Pick<DungeonPuzzle, "scenario">, kind: Building): boolean =>
  scenarioOf(state)?.allowed.includes(kind) ?? true;

/** True when a scenario allows no more buildings at the same time. */
export function isFull(state: Pick<DungeonState, "scenario" | "built">): boolean {
  const most = scenarioOf(state)?.most;

  return most !== undefined && state.built.filter(Boolean).length >= most;
}

/** True when the goal of a scenario cannot be reached any more. A chest still inside is not lost. */
export function hasFailed(
  state: Pick<DungeonState, "scenario" | "chests" | "life" | "heroes">,
): boolean {
  switch (scenarioOf(state)?.goal) {
    case "chests":
      return state.chests + state.heroes.filter(({ hasChest }) => hasChest).length < CHESTS;
    case "life":
      return state.life < LIFE;
    default:
      return false;
  }
}

/** The goals in a few words. */
const GOALS: Readonly<Record<Goal, string>> = {
  survive: "Survive",
  chests: "Lose no chest",
  life: "Lose no life",
};

/** What a scenario asks for, with its limit. It has to fit into one line of the panel. */
export const goalText = ({ goal, most }: Scenario): string =>
  most === undefined ? GOALS[goal] : `${GOALS[goal]}, max. ${most} buildings`;
