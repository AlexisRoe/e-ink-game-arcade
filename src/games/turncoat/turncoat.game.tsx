import "./turncoat.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  create,
  isAction,
  isPuzzle,
  outcome,
  PIECE_COUNTS,
  pieceCount,
  start,
} from "./turncoat.utils";
import { TurncoatBoard } from "./turncoat-board.component";

/** Rules of Turncoat. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> capture until only one piece is left.
      </p>
      <ul>
        <li>
          Every move must capture a piece. There are no sides: any piece may capture any other.
        </li>
        <li>
          Your piece then becomes the piece it captured: a rook that takes a knight goes on as a
          knight.
        </li>
        <li>
          Pieces capture as in chess. King: one step in any direction. Queen: any distance in any
          direction. Rook: straight. Bishop: diagonally. Knight: in an L, over other pieces. Pawn:
          one step diagonally, upward only.
        </li>
        <li>There is no check: a king is a piece like the others.</li>
        <li>Every layout can be solved.</li>
      </ul>
      <h3>Playing here</h3>
      <p>
        Tap a piece. Dashed frames show what it can capture; tap one of them. Undo takes captures
        back.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "pieces",
      legend: "Pieces",
      choices: PIECE_COUNTS.map((count) => ({ value: String(count), label: `${count} pieces` })),
      initial: "7",
    },
  ],
  create: ({ pieces }, randomInt) => create(Number(pieces), randomInt).puzzle,
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  canUndo: () => true,
  moves: ({ captures }) => captures,
  figures: (state) => [
    { label: "Captures", value: state.captures },
    { label: "Pieces", value: pieceCount(state) },
  ],
  Board: TurncoatBoard,
  Rules,
});
