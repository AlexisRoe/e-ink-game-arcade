import "./siege.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  HEARTS,
  isAction,
  isPuzzle,
  type Level,
  MAX_LEVEL,
  outcome,
  type SiegeAction,
  type SiegeState,
  score,
  start,
  WAVES,
} from "./siege.utils";
import { SiegeBoard } from "./siege-board.component";
import { create } from "./siege-create.utils";

/** Says how the siege ended. */
function headline(state: SiegeState): string | null {
  const result = outcome(state);

  if (!result) return null;

  return result === "won" ? "The castle stands!" : "The castle has fallen";
}

/** The plan before the wave that was lost, so that only this wave is played again. */
function beforeLastWave(actions: readonly SiegeAction[]): readonly SiegeAction[] {
  return actions.slice(
    0,
    Math.max(
      0,
      actions.findLastIndex(({ type }) => type === "horn"),
    ),
  );
}

/** Rules of Siege. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> hold the castle against {WAVES.length} waves. Every enemy that reaches it costs
        one of its {HEARTS} hearts, a ram costs three.
      </p>
      <ul>
        <li>
          Between the waves you have all the time you want. Tap a free tile to build a tower, or a
          tower to improve it up to level {MAX_LEVEL}. Every level adds the same damage again.
        </li>
        <li>
          <b>Archers</b> are cheap and shoot two tiles far. A <b>ballista</b> shoots three tiles far
          and hits hard. A <b>catapult</b> only reaches the tiles around it, but hits every enemy
          there.
        </li>
        <li>
          “Covers” is the number of road tiles a tower would reach from that tile: the more, the
          longer it shoots. Bends of the road are good places.
        </li>
        <li>
          Then sound the horn. In every step the enemies walk one tile and each tower shoots once,
          at the enemy closest to the castle. Riders walk two tiles, rams one tile every other step.
        </li>
        <li>Defeated enemies and every wave you survive bring gold.</li>
        <li>If the castle falls, you can change the plan for that last wave and try it again.</li>
      </ul>
      <p>The number on an enemy is its health. The score is 20 points per heart left.</p>
    </>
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
  canUndo: ({ isFighting, newBuilds }) => !isFighting && newBuilds > 0,
  retryActions: beforeLastWave,
  moves: ({ builds }) => builds,
  figures: ({ wave, gold, hearts }) => [
    { label: "Wave", value: `${Math.min(wave + 1, WAVES.length)} of ${WAVES.length}` },
    { label: "Gold", value: gold },
    { label: "Hearts", value: `${hearts} of ${HEARTS}` },
  ],
  Board: SiegeBoard,
  Rules,
});
