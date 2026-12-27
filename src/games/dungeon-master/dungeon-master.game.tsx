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
import { OFFERED_FIELDS } from "./dungeon-offers.constants";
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

  return state.life === 0 ? "The dungeon master has fallen" : "Your treasure is gone";
}

/** True for rounds without a last wave. */
const isEndless = ({ length }: GameOptions): boolean => length === "endless";

export default defineGame({
  options: OFFERED_FIELDS,
  // Settings that are not offered yet keep their usual value.
  create: ({ level, length = "12", shape = "corridor", master = "classic" }, randomInt) =>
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
