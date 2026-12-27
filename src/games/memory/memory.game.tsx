import "./memory.css";
import { defineGame } from "@/arcade/game.types";
import { isCount } from "@/storage/guards.utils";
import { apply, create, isPuzzle, LAYOUTS, outcome, start } from "./memory.utils";
import { MemoryBoard } from "./memory-board.component";

/** Rules of Memory. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> find all pairs in as few turns as you can.
      </p>
      <ul>
        <li>Tap two cards to turn them up. If they show the same picture, the pair is found.</li>
        <li>
          If not, both stay open as long as you like: they are turned down again when you tap the
          next card.
        </li>
        <li>Every two cards turned up count as one turn.</li>
      </ul>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "cards",
      legend: "Cards",
      choices: Object.keys(LAYOUTS).map((value) => ({ value, label: `${value} cards` })),
      initial: "20",
    },
  ],
  create: ({ cards }, randomInt) => create(Number(cards), randomInt),
  isPuzzle,
  isAction: isCount,
  start,
  apply,
  outcome,
  moves: ({ turns, open }) => (turns === 0 ? open.length : turns),
  figures: ({ turns, found, deck }) => [
    { label: "Turns", value: turns },
    { label: "Pairs", value: `${found.length / 2} of ${deck.length / 2}` },
  ],
  Board: MemoryBoard,
  Rules,
});
