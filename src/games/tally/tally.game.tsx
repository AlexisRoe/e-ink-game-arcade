import "./tally.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  create,
  isAction,
  isPuzzle,
  LEVEL_IDS,
  LEVELS,
  type LevelId,
  outcome,
  start,
  tokenCount,
} from "./tally.utils";
import { TallyBoard } from "./tally-board.component";

/** Rules of Tally. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> find all tokens. The number at each row and column tells{" "}
        <b>how many tokens it contains</b>.
      </p>
      <ul>
        <li>
          Choose a mark at the side, then tap a cell: Token where one is, Free where none can be,
          and Unsure where you want to think again.
        </li>
        <li>Tap a cell with the same mark again to clear it. Another mark replaces it.</li>
        <li>Grey cells with a frame are given. They are right and cannot be changed.</li>
        <li>
          A number is struck through when its line has that many tokens, and boxed when it has too
          many. That only counts your tokens: they can still be in the wrong cells.
        </li>
        <li>Only tokens count in the end. You do not have to mark the free cells.</li>
        <li>Every grid has exactly one solution, and you never have to guess.</li>
      </ul>
      <h3>Two hints</h3>
      <p>
        When a line has all its tokens, the rest of it is free. And when a line has only as many
        open cells as tokens are missing, each of them holds one.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "level",
      legend: "Level",
      choices: LEVEL_IDS.map((value) => ({
        value,
        label: `${value}: ${LEVELS[value].cols} × ${LEVELS[value].rows}`,
      })),
      initial: "1",
    },
  ],
  create: ({ level }, randomInt) => create(level as LevelId, randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  canUndo: () => true,
  moves: ({ moves }) => moves,
  figures: (state) => [
    { label: "Tokens", value: `${tokenCount(state)} of ${state.tokens.length}` },
  ],
  Board: TallyBoard,
  Rules,
});
