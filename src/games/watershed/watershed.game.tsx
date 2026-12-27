import "./watershed.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  create,
  FIELD_COUNT,
  isAction,
  isPuzzle,
  type Level,
  outcome,
  STONES,
  start,
  type WatershedState,
  wateredCount,
} from "./watershed.utils";
import { WatershedBoard } from "./watershed-board.component";

/** Says why a round was lost. */
function headline(state: WatershedState): string | null {
  if (outcome(state) !== "lost") return null;

  if (state.wet.includes(state.village)) return "The village is flooded";

  const dry = FIELD_COUNT - wateredCount(state);

  return dry === 1 ? "One field stayed dry" : `${dry} fields stayed dry`;
}

/** Rules of Watershed. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> shape the land so that the rain waters all {FIELD_COUNT} fields and the village
        stays dry.
      </p>
      <ul>
        <li>
          <b>Water spreads to every tile beside it that is not higher</b>, but never diagonally.
          Once it has run down, it cannot come up again.
        </li>
        <li>
          Darker ground is higher, from 0 to 3. A thick line marks a drop. Areas without a line
          inside are level: water fills them completely.
        </li>
        <li>
          You have {STONES} stones. Each one digs a tile one level lower or raises it by one. Dig to
          open a way, raise to build a dam. The spring, the fields and the village stay as they are.
        </li>
        <li>Fields and village lie on the lowest ground: water that touches them reaches them.</li>
        <li>
          <b>Without your help the village is always flooded</b>, and at least one field stays dry.
        </li>
        <li>Then let it rain and watch. When the village gets wet, the game is lost.</li>
        <li>If the plan fails, you can change it and try the same land again.</li>
        <li>Every land can be solved, often in more than one way.</li>
      </ul>
      <h3>Playing here</h3>
      <p>
        Choose Dig or Raise at the side, then tap tiles. Undo takes a stone back. Start at the
        spring and follow the water in your mind: where does it stop before a field, and where does
        it reach the village?
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "level",
      legend: "Difficulty",
      choices: [
        { value: "easy", label: "Easy: needs at least 2 stones" },
        { value: "normal", label: "Normal: needs at least 3 stones" },
      ],
      initial: "easy",
    },
  ],
  create: ({ level }, randomInt) => create(level as Level, randomInt).puzzle,
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  headline,
  canUndo: ({ phase }) => phase === "plan",
  retryActions: (actions) => actions.filter(({ type }) => type === "raise" || type === "dig"),
  moves: ({ stones }) => STONES - stones,
  figures: (state) => [
    { label: "Stones left", value: `${state.stones} of ${STONES}` },
    { label: "Fields watered", value: `${wateredCount(state)} of ${FIELD_COUNT}` },
  ],
  Board: WatershedBoard,
  Rules,
});
