import type { OptionField } from "@/arcade/game.types";
import {
  BUILDINGS,
  type Building,
  type Length,
  type Master,
  type Shape,
} from "./dungeon.constants";

/** Buildings whose rules are not finished. Take one out of this list to show it in the palette. */
const UNFINISHED: readonly Building[] = [
  "ballista",
  "vent",
  "trapdoor",
  "door",
  "bomber",
  "workshop",
  "prison",
  "altar",
];

/** Buildings the player can choose. The rules themselves know all of them. */
export const OFFERED_BUILDINGS: readonly Building[] = BUILDINGS.filter(
  (kind) => !UNFINISHED.includes(kind),
);

/** Choices whose rules are finished. Add one here to show it in the settings. */
const FINISHED: {
  readonly length: readonly Length[];
  readonly master: readonly Master[];
  readonly shape: readonly Shape[];
} = { length: ["12"], master: ["classic"], shape: ["corridor"] };

/** The rule settings with all their choices, also the unfinished ones. */
const FIELDS: readonly OptionField[] = [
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
];

/** The settings to show: only finished choices, and no field without a choice. */
export const OFFERED_FIELDS: readonly OptionField[] = FIELDS.map((field) => {
  const finished: readonly string[] | undefined = FINISHED[field.id as keyof typeof FINISHED];

  return finished
    ? { ...field, choices: field.choices.filter(({ value }) => finished.includes(value)) }
    : field;
}).filter(({ choices }) => choices.length > 1);
