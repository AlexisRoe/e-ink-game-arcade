import "./target.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  create,
  isAction,
  isPuzzle,
  type Level,
  outcome,
  score,
  start,
  TARGETS,
} from "./target.utils";
import { TargetBoard } from "./target-board.component";

/** Rules of Target. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> calculate with the number tiles until one of them shows exactly the target. A
        round has {TARGETS} targets.
      </p>
      <ul>
        <li>
          Tap a number, an operator and a second number. The result replaces both, and you can go on
          with it at once.
        </li>
        <li>Every result must be a whole number above zero.</li>
        <li>
          Each number can be used once. Some may be left over, unless you play with “Use all
          numbers”.
        </li>
        <li>Every target can be reached, often in more than one way. You cannot lose.</li>
      </ul>
      <p>
        <b>Example:</b> make 44 with 4, 6, 9 and 2. 9 + 2 = 11, then 11 × 4 = 44. The 6 is left
        over.
      </p>
      <h3>When you are stuck</h3>
      <p>
        Undo takes back one calculation, “Put tiles back” all of them. A hint shows the next step,
        or tells you that there is no way from here. The score is 100, less 10 for every hint.
      </p>
      <p>
        It often helps to look for a multiplication that comes close to the target, and to make up
        the difference with the other numbers.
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
        { value: "easy", label: "Easy" },
        { value: "normal", label: "Normal" },
        { value: "hard", label: "Hard" },
      ],
      initial: "easy",
    },
    {
      id: "use",
      legend: "Numbers",
      choices: [
        { value: "some", label: "Some may be left over" },
        { value: "all", label: "Use all numbers" },
      ],
      initial: "some",
    },
  ],
  create: ({ level, use }, randomInt) => create(level as Level, use === "all", randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  score,
  // A hint that was read cannot be given back.
  canUndo: ({ hint }) => hint === null,
  moves: ({ moves, hints }) => moves + hints,
  figures: ({ reached, hints }) => [
    { label: "Reached", value: `${reached} of ${TARGETS}` },
    { label: "Hints", value: hints },
  ],
  Board: TargetBoard,
  Rules,
});
