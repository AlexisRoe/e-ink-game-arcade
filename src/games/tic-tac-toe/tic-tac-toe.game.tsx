import "./tic-tac-toe.css";
import { defineGame } from "@/arcade/game.types";
import { isInt } from "@/storage/guards.utils";
import {
  apply,
  isPuzzle,
  LEVELS,
  type Level,
  outcome,
  respond,
  SIZE,
  start,
  winner,
} from "./tic-tac-toe.utils";
import { TicTacToeBoard } from "./tic-tac-toe-board.component";

/** Levels in words. */
const LEVEL_NAMES: Readonly<Record<Level, string>> = {
  easy: "Tablet, easy",
  medium: "Tablet, medium",
  perfect: "Tablet, perfect",
  friend: "Two players",
};

/** Rules of Tic-Tac-Toe. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> get three of your marks in a row, a column or a diagonal.
      </p>
      <ul>
        <li>Players take turns. Tap an empty cell to put your mark there.</li>
        <li>You are X. Who starts is drawn anew for every game.</li>
        <li>
          The easy tablet plays at random, the medium one sees rows of three coming, and the perfect
          one never loses: a draw is the best you can get.
        </li>
        <li>Games between two players are not recorded in the history.</li>
      </ul>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "level",
      legend: "Opponent",
      choices: LEVELS.map((value) => ({ value, label: LEVEL_NAMES[value] })),
      initial: "medium",
    },
  ],
  create: ({ level }, randomInt) => ({
    level: level as Level,
    first: randomInt(2) === 0 ? ("X" as const) : ("O" as const),
  }),
  isPuzzle,
  isAction: (value): value is number => isInt(value, 0, SIZE * SIZE - 1),
  start,
  apply,
  outcome,
  respond,
  moves: ({ cells, level }) =>
    cells.filter((mark) => mark === "X" || (level === "friend" && mark)).length,
  figures: () => [],
  headline: (state) => {
    const best = winner(state);

    return state.level === "friend" && best ? `${best} wins!` : null;
  },
  isRecorded: ({ level }) => level !== "friend",
  Board: TicTacToeBoard,
  Rules,
});
