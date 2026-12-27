import "./sonar.css";
import { defineGame } from "@/arcade/game.types";
import { isCount } from "@/storage/guards.utils";
import {
  apply,
  create,
  foundCount,
  isPuzzle,
  outcome,
  SUB_COUNT,
  score,
  start,
} from "./sonar.utils";
import { MARKS_ON, SonarBoard } from "./sonar-board.component";

/** Rules of Sonar. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> find the three submarines in as few pings as you can.
      </p>
      <ul>
        <li>
          Tap a cell to ping it. The number is the distance to the nearest submarine. Diagonal steps
          count as one, so a 2 means: a submarine is on the square ring two steps away, and none is
          closer.
        </li>
        <li>Ping the submarine itself to find it.</li>
        <li>
          Found submarines still echo: every number is the distance to the nearest of all three.
        </li>
        <li>
          Small dots mark water that the numbers rule out. You can turn them off in the options.
        </li>
      </ul>
      <h3>Points</h3>
      <p>
        The par is what a careful player needs for this very sea. Reaching it gives 100 points,
        every ping fewer 10 more, every ping more 10 less.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "marks",
      legend: "Mark water that is ruled out",
      choices: [
        { value: MARKS_ON, label: "With marks" },
        { value: "off", label: "Without marks" },
      ],
      initial: MARKS_ON,
    },
  ],
  create: (_, randomInt) => create(randomInt),
  isPuzzle,
  isAction: isCount,
  start,
  apply,
  outcome,
  score,
  moves: ({ pings }) => pings.length,
  figures: (state) => [
    { label: "Pings", value: state.pings.length },
    { label: "Par", value: state.par },
    { label: "Found", value: `${foundCount(state)} of ${SUB_COUNT}` },
  ],
  Board: SonarBoard,
  Rules,
});
