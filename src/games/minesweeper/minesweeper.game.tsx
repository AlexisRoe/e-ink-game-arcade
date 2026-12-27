import "./minesweeper.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  create,
  FIELD_IDS,
  FIELDS,
  type FieldId,
  isAction,
  isPuzzle,
  minesLeft,
  outcome,
  start,
} from "./minesweeper.utils";
import { MinesweeperBoard } from "./minesweeper-board.component";

/** Rules of Minesweeper. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> dig up every cell without a mine.
      </p>
      <ul>
        <li>A number tells how many of the cells around it hide a mine. Blank means none.</li>
        <li>The first cell you dig up is always safe, and so are the cells around it.</li>
        <li>
          Choose Flag at the side to mark a cell where you expect a mine. A flagged cell cannot be
          dug up; tap it again with Flag to remove the flag.
        </li>
        <li>
          When a number has all its flags, tap the number to dig up the other cells around it at
          once. A wrong flag is dangerous then.
        </li>
        <li>Digging up a mine ends the game.</li>
      </ul>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "field",
      legend: "Field",
      choices: FIELD_IDS.map((value) => {
        const { cols, rows, mines } = FIELDS[value];

        return { value, label: `${cols} × ${rows}, ${mines} mines` };
      }),
      initial: "small",
    },
  ],
  create: ({ field }, randomInt) => create(field as FieldId, randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  moves: ({ digs }) => digs,
  figures: (state) => [{ label: "Mines left", value: minesLeft(state) }],
  Board: MinesweeperBoard,
  Rules,
});
