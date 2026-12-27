import "./whodunit.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  create,
  isAction,
  isPuzzle,
  outcome,
  SIZES,
  start,
  type WhodunitState,
} from "./whodunit.utils";
import { WhodunitBoard } from "./whodunit-board.component";
import { truthText, VICTIM } from "./whodunit-names.utils";

/** Names the culprit after a wrong accusation. */
function headline(state: WhodunitState): string | null {
  const result = outcome(state);

  if (!result) return null;

  return result === "won" ? "Case solved!" : `Wrong! ${truthText(state)}`;
}

/** Rules of Whodunit. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> {VICTIM} was murdered. Find out who was in that room, and with which weapon.
      </p>
      <ul>
        <li>
          At the time of the murder <b>every suspect was in a different room</b>, and{" "}
          <b>every suspect had a different weapon</b>.
        </li>
        <li>All clues are true. Together they lead to one solution, without any guessing.</li>
        <li>When you are sure, choose “Accuse…”. You have only one try.</li>
      </ul>
      <h3>The note board</h3>
      <p>
        Every box stands for a pair, such as a suspect and a room. Tap once for a cross (not
        possible), again for a check mark (certain), and again to clear it. A check mark puts dots
        in the rest of its row and column, because nothing else is possible there.
      </p>
      <p>
        When only one box is left in a row or column, it is certain. The three parts help each
        other: if the rope was in the attic and a suspect was not in the attic, that suspect did not
        have the rope.
      </p>
      <p>Tap a clue to strike it out when you have used it.</p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "size",
      legend: "Suspects",
      choices: SIZES.map((size) => ({ value: String(size), label: `${size} suspects` })),
      initial: "3",
    },
  ],
  create: ({ size }, randomInt) => create(Number(size), randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  headline,
  canUndo: ({ accused }) => accused === null,
  moves: ({ moves }) => moves,
  figures: ({ suspects, struck, clues }) => [
    { label: "Suspects", value: suspects.length },
    { label: "Clues used", value: `${struck.length} of ${clues.length}` },
  ],
  Board: WhodunitBoard,
  Rules,
});
