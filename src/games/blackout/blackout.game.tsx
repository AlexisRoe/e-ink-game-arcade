import "./blackout.css";
import { defineGame } from "@/arcade/game.types";
import { apply, create, isAction, isPuzzle, outcome, SIZES, start } from "./blackout.utils";
import { BlackoutBoard } from "./blackout-board.component";

/** Rules of Blackout. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> put out every light, so that the whole board is black.
      </p>
      <ul>
        <li>
          Tap any tile. It changes together with the tiles directly above, below, left and right of
          it: lights go out, and dark tiles light up.
        </li>
        <li>The order of your taps does not matter, and tapping a tile twice changes nothing.</li>
        <li>
          Every board can be solved. “Fewest” above the board is the smallest number of taps that
          does it.
        </li>
      </ul>
      <h3>A hint to start with</h3>
      <p>
        Work downward: put out the lights of one row by tapping the tiles right below them. If
        lights stay on in the last row, try other taps in the first row and work down again.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "size",
      legend: "Size",
      choices: SIZES.map((size) => ({ value: String(size), label: `${size} × ${size}` })),
      initial: "3",
    },
  ],
  create: ({ size }, randomInt) => create(Number(size), randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  canUndo: () => true,
  moves: ({ taps }) => taps,
  figures: ({ taps, best }) => [
    { label: "Taps", value: taps },
    { label: "Fewest", value: best },
  ],
  Board: BlackoutBoard,
  Rules,
});
