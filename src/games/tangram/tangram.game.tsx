import "./tangram.css";
import { defineGame } from "@/arcade/game.types";
import {
  ALL_LEVELS,
  apply,
  create,
  fittingPieces,
  isAction,
  isPuzzle,
  type LevelId,
  outcome,
  start,
} from "./tangram.utils";
import { TangramBoard } from "./tangram-board.component";
import { FIGURES } from "./tangram-figures.constants";
import { PIECES } from "./tangram-shapes.utils";

/** Rules of Tangram. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> fill the light figure with <b>all seven pieces</b>.
      </p>
      <ul>
        <li>Pieces must not overlap or stick out.</li>
        <li>
          The pieces are always the same: two large triangles, a medium one, two small ones, a
          square and a parallelogram.
        </li>
        <li>
          A piece can fit and still be wrong, when the others find no place any more. Many figures
          can be composed in more than one way, and every way counts.
        </li>
        <li>You cannot lose, and there is no hurry.</li>
      </ul>
      <h3>Playing here</h3>
      <p>
        Tap a piece to select it: it turns white. Then tap the place where its middle should be. It
        can lie anywhere, and moves to the nearest corner when it fits there. Tap the selected piece
        or use the buttons to turn it where it lies. Only the parallelogram can be flipped, because
        the others look the same from behind. A hint puts one piece where it belongs, and what lies
        there back beside the figure.
      </p>
      <h3>A good start</h3>
      <p>Look for places for the two large triangles first: there are only a few.</p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "level",
      legend: "Figures",
      choices: [
        { value: "easy", label: "Easy: many corners" },
        { value: "normal", label: "Normal" },
        { value: "hard", label: "Hard: plain shapes" },
        { value: ALL_LEVELS, label: "All figures" },
      ],
      initial: "easy",
    },
  ],
  create: ({ level }, randomInt) => create(level as LevelId | typeof ALL_LEVELS, randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  canUndo: () => true,
  moves: ({ moves, hints }) => moves + hints,
  figures: (state) => [
    { label: "Figure", value: FIGURES[state.figure]?.name ?? "" },
    { label: "Pieces that fit", value: `${fittingPieces(state).length} of ${PIECES.length}` },
    { label: "Hints", value: state.hints },
  ],
  Board: TangramBoard,
  Rules,
});
