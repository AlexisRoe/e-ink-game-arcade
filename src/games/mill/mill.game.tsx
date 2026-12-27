import "./mill.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  type BoardName,
  countOf,
  isAction,
  isPuzzle,
  type Level,
  type MillState,
  outcome,
  QUIET_LIMIT,
  start,
} from "./mill.utils";
import { respond } from "./mill-ai.utils";
import { MillBoard } from "./mill-board.component";

/** Names the winner of a game between two people. */
function headline({ level, winner }: MillState): string | null {
  if (level !== "friend" || !winner) return null;

  return winner === 1 ? "Black wins!" : "White wins!";
}

/** Rules of Mill. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> leave your opponent with only two men, or without a possible move. The game is
        also known as Nine Men’s Morris and was popular in the Middle Ages.
      </p>
      <ol>
        <li>
          <b>Placing:</b> take turns to put your men on free points until none are left to place.
        </li>
        <li>
          <b>Moving:</b> then move one man per turn along a line to the next free point.
        </li>
        <li>
          <b>Jumping:</b> with only three men left, you may move to any free point.
        </li>
      </ol>
      <p>
        <b>Three men in a row along a line are a mill.</b> Whenever you close one, you take a man of
        your opponent. Men in a mill are safe, unless all of them are in mills. You can open a mill
        and close it again later.
      </p>
      <p>
        The game is a draw when the same position appears three times, or after {QUIET_LIMIT} moves
        without a capture. Black starts, and your colour is drawn for every game.
      </p>
      <h3>Playing here</h3>
      <p>
        Tap a man, then one of the circles. The text at the side always says what to do next. The
        tablet answers at once: a dot marks the man it played, a cross the place of a man it took.
        Games between two people are not recorded.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "level",
      legend: "Opponent",
      choices: [
        { value: "easy", label: "Tablet, easy" },
        { value: "medium", label: "Tablet, medium" },
        { value: "hard", label: "Tablet, hard" },
        { value: "friend", label: "Two players" },
      ],
      initial: "easy",
    },
    {
      id: "board",
      legend: "Board",
      choices: [
        { value: "nine", label: "Nine men" },
        { value: "nine-no-jump", label: "Nine men, no jumping" },
        { value: "six", label: "Six men, no jumping" },
      ],
      initial: "nine",
    },
  ],
  create: ({ level, board }, randomInt) => ({
    board: board as BoardName,
    level: level as Level,
    human: level === "friend" || randomInt(2) === 0 ? (1 as const) : (2 as const),
  }),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  respond,
  headline,
  isRecorded: ({ level }) => level !== "friend",
  moves: ({ moves }) => moves,
  figures: ({ points, hands }) => [
    { label: "Black", value: countOf(points, 1) + hands[0] },
    { label: "White", value: countOf(points, 2) + hands[1] },
  ],
  Board: MillBoard,
  Rules,
});
