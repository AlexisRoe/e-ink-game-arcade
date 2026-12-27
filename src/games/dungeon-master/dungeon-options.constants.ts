import type { OptionField } from "@/arcade/game.types";
import { SCENARIOS } from "./dungeon-scenarios.constants";

/** Choice of the scenario field for an ordinary round. */
export const NO_SCENARIO = "none";

/** The rule settings of a round. */
export const FIELDS: readonly OptionField[] = [
  {
    id: "level",
    legend: "Difficulty",
    choices: [
      { value: "easy", label: "Easy" },
      { value: "normal", label: "Normal" },
      { value: "hard", label: "Hard" },
    ],
    initial: "easy",
  },
  {
    id: "length",
    legend: "Length",
    choices: [
      { value: "8", label: "8 waves" },
      { value: "12", label: "12 waves" },
      { value: "endless", label: "Endless" },
    ],
    initial: "12",
  },
  {
    id: "master",
    legend: "Master",
    choices: [
      { value: "classic", label: "Classic" },
      { value: "necromancer", label: "Necromancer" },
      { value: "warlord", label: "Warlord" },
    ],
    initial: "classic",
  },
  {
    id: "shape",
    legend: "Dungeon",
    choices: [
      { value: "corridor", label: "Corridor" },
      { value: "fork", label: "Fork" },
      { value: "cavern", label: "Cavern" },
    ],
    initial: "corridor",
  },
  {
    id: "scenario",
    legend: "Scenario",
    choices: [
      { value: NO_SCENARIO, label: "None" },
      ...Object.entries(SCENARIOS).map(([value, { title }]) => ({ value, label: title })),
    ],
    initial: NO_SCENARIO,
    isDropdown: true,
    isExclusive: true,
  },
];
