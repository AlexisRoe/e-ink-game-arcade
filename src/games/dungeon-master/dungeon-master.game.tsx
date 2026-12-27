import "./dungeon-master.css";
import { defineGame } from "@/arcade/game.types";
import { CHESTS, type Level, LIFE, RAIDS } from "./dungeon.constants";
import type { DungeonAction, DungeonState } from "./dungeon.types";
import { apply, isAction, isPuzzle, outcome, score, start } from "./dungeon.utils";
import { DungeonBoard } from "./dungeon-board.component";
import { create } from "./dungeon-create.utils";
import { DungeonGuide } from "./dungeon-guide.component";

/** Says how the raids ended. */
function headline(state: DungeonState): string | null {
  const result = outcome(state);

  if (!result) return null;

  if (result === "won") return "Your dungeon stands!";

  return state.life === 0 ? "The dungeon master has fallen" : "Your treasure is gone";
}

/** The dungeon before the raid that was lost, so that only this raid is played again. */
function beforeLastRaid(actions: readonly DungeonAction[]): readonly DungeonAction[] {
  return actions.slice(
    0,
    Math.max(
      0,
      actions.findLastIndex(({ type }) => type === "open"),
    ),
  );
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
  canUndo: ({ isRaided, newWorks }) => !isRaided && newWorks > 0,
  retryActions: beforeLastRaid,
  moves: ({ works }) => works,
  figures: ({ raid, gold, chests, life }) => [
    { label: "Raid", value: `${Math.min(raid + 1, RAIDS.length)} of ${RAIDS.length}` },
    { label: "Gold", value: gold },
    { label: "Chests", value: `${chests} of ${CHESTS}` },
    { label: "Life", value: `${life} of ${LIFE}` },
  ],
  Board: DungeonBoard,
  hasHelp: true,
  Rules: DungeonGuide,
});
