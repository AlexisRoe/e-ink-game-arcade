import "./dungeon-master.css";
import { defineGame, type Figure, type GameOptions } from "@/arcade/game.types";
import {
  CHESTS,
  type Length,
  type Level,
  LIFE,
  type Master,
  type Shape,
} from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import { apply, beforeLastWave, isAction, isPuzzle, outcome, score, start } from "./dungeon.utils";
import { DungeonBoard } from "./dungeon-board.component";
import { create } from "./dungeon-create.utils";
import { DungeonGuide } from "./dungeon-guide.component";
import { FIELDS, NO_SCENARIO } from "./dungeon-options.constants";
import { hasFailed, puzzleOf, scenarioOf } from "./dungeon-scenarios.utils";
import { waveCount } from "./dungeon-waves.utils";

/** The wave the player is in, and how many there are; the points of a finished endless round. */
function waveFigure(state: DungeonState): Figure {
  const { length, beaten } = state;

  if (length === "endless") {
    return outcome(state)
      ? { label: "Waves beaten", value: beaten }
      : { label: "Wave", value: `${beaten + 1}` };
  }

  const count = waveCount(state);

  return { label: "Wave", value: `${Math.min(beaten + 1, count)} of ${count}` };
}

/** Says how the waves ended. */
function headline(state: DungeonState): string | null {
  const result = outcome(state);

  if (!result) return null;

  if (result === "won") {
    return state.length === "endless" ? "Nobody dares to come any more" : "Your dungeon stands!";
  }

  if (state.life === 0) return "The dungeon master has fallen";

  const isChestLeft = state.chests > 0 || state.heroes.some(({ hasChest }) => hasChest);

  if (isChestLeft && hasFailed(state)) {
    return scenarioOf(state)?.goal === "life"
      ? "They got to you: goal missed"
      : "A chest is gone: goal missed";
  }

  return "Your treasure is gone";
}

/** True for rounds without a last wave. A scenario has its own waves, whatever length is chosen. */
const isEndless = ({ length, scenario = NO_SCENARIO }: GameOptions): boolean =>
  length === "endless" && scenario === NO_SCENARIO;

export default defineGame({
  options: FIELDS,
  create: (
    { level, length = "12", shape = "corridor", master = "classic", scenario = NO_SCENARIO },
    randomInt,
  ) =>
    puzzleOf(scenario) ??
    create(
      {
        level: level as Level,
        length: length as Length,
        shape: shape as Shape,
        master: master as Master,
      },
      randomInt,
    ),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  headline,
  score,
  canUndo: ({ newWorks }) => newWorks > 0,
  retryActions: beforeLastWave,
  isEndless,
  // Otherwise its last wave could be repeated until it is beaten.
  canRetry: (options) => !isEndless(options),
  moves: ({ works }) => works,
  figures: (state) => [
    waveFigure(state),
    { label: "Gold", value: state.gold },
    { label: "Chests", value: `${state.chests} of ${CHESTS}` },
    { label: "Life", value: `${state.life} of ${LIFE}` },
  ],
  Board: DungeonBoard,
  hasHelp: true,
  Rules: DungeonGuide,
});
