import "./reversi.css";
import { defineGame } from "@/arcade/game.types";
import { isInt } from "@/storage/guards.utils";
import {
  apply,
  countOf,
  type Goal,
  isPuzzle,
  type Level,
  outcome,
  type ReversiState,
  SIZES,
  start,
  winner,
} from "./reversi.utils";
import { respond } from "./reversi-ai.utils";
import { ReversiBoard } from "./reversi-board.component";

/** Names the winner of a game between two people. */
function headline(state: ReversiState): string | null {
  const best = winner(state);

  if (state.level !== "friend" || !best) return null;

  return best === 1 ? "Black wins!" : "White wins!";
}

/** Rules of Reversi. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> have more discs of your colour than your opponent when nobody can play any
        more.
      </p>
      <ul>
        <li>
          Place a disc so that it <b>traps discs of the other colour</b> in a straight line between
          itself and another disc of yours. Lines run along rows, columns and diagonals.
        </li>
        <li>All trapped discs turn over to your colour, in every direction at once.</li>
        <li>You can only play where you trap something. Dots show these cells.</li>
        <li>Who cannot play is skipped. Black starts, and your colour is drawn for every game.</li>
      </ul>
      <h3>Two hints</h3>
      <p>
        Discs in a corner can never be turned over again, so try to get the corners and do not play
        right beside an empty one. Having many discs early on is no advantage: the lead often
        changes at the very end.
      </p>
      <h3>Playing here</h3>
      <p>
        The tablet answers at once. A frame shows its last disc, and dots mark the discs it turned.
        With “Fewest discs win” everything is reversed. Games between two people are not recorded.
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
      id: "size",
      legend: "Board",
      choices: SIZES.map((size) => ({ value: String(size), label: `${size} × ${size}` })),
      initial: "8",
    },
    {
      id: "goal",
      legend: "Goal",
      choices: [
        { value: "most", label: "Most discs win" },
        { value: "fewest", label: "Fewest discs win" },
      ],
      initial: "most",
    },
  ],
  create: ({ level, size, goal }, randomInt) => ({
    size: Number(size),
    level: level as Level,
    goal: goal as Goal,
    human: level === "friend" || randomInt(2) === 0 ? (1 as const) : (2 as const),
  }),
  isPuzzle,
  isAction: (value): value is number => isInt(value, 0, Math.max(...SIZES) ** 2 - 1),
  start,
  apply,
  outcome,
  respond,
  headline,
  isRecorded: ({ level }) => level !== "friend",
  moves: ({ moves }) => moves,
  figures: ({ cells }) => [
    { label: "Black", value: countOf(cells, 1) },
    { label: "White", value: countOf(cells, 2) },
  ],
  Board: ReversiBoard,
  Rules,
});
