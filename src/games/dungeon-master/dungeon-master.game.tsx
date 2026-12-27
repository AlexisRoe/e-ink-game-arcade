import "./dungeon-master.css";
import { defineGame } from "@/arcade/game.types";
import { CHESTS, type Level, LIFE, WAVES } from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import { apply, beforeLastWave, isAction, isPuzzle, outcome, score, start } from "./dungeon.utils";
import { DungeonBoard } from "./dungeon-board.component";
import { create } from "./dungeon-create.utils";
import { DungeonGuide } from "./dungeon-guide.component";

/** Says how the waves ended. */
function headline(state: DungeonState): string | null {
  const result = outcome(state);

  if (!result) return null;

  if (result === "won") return "Your dungeon stands!";

  return state.life === 0 ? "The dungeon master has fallen" : "Your treasure is gone";
}

export default defineGame({
  options: [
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
  ],
  create: ({ level }, randomInt) => create(level as Level, randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  headline,
  score,
  canUndo: ({ newWorks }) => newWorks > 0,
  retryActions: beforeLastWave,
  moves: ({ works }) => works,
  figures: ({ beaten, gold, chests, life }) => [
    { label: "Wave", value: `${Math.min(beaten + 1, WAVES)} of ${WAVES}` },
    { label: "Gold", value: gold },
    { label: "Chests", value: `${chests} of ${CHESTS}` },
    { label: "Life", value: `${life} of ${LIFE}` },
  ],
  Board: DungeonBoard,
  hasHelp: true,
  Rules: DungeonGuide,
});
