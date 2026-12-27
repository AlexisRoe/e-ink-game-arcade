import "./bridges.css";
import { defineGame } from "@/arcade/game.types";
import { isCount } from "@/storage/guards.utils";
import {
  apply,
  bridgesPerIsland,
  create,
  isPuzzle,
  outcome,
  SEA_IDS,
  SEAS,
  type SeaId,
  start,
} from "./bridges.utils";
import { BridgesBoard } from "./bridges-board.component";

/** Rules of Bridges. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> connect all islands into one network.
      </p>
      <ul>
        <li>The number on an island tells how many bridges must end there.</li>
        <li>Bridges run straight, across or down, to the next island. They never cross.</li>
        <li>Two islands are linked by at most two bridges.</li>
        <li>In the end every island can be reached from every other one.</li>
      </ul>
      <h3>Playing here</h3>
      <p>
        Tap an island. Dashed frames show where a bridge can go; tap one to build a bridge, again
        for a second one, and once more to remove both. An island turns solid when its number fits,
        and its number is struck through when it has too many bridges.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "sea",
      legend: "Size",
      choices: SEA_IDS.map((value) => ({ value, label: `${SEAS[value].islands} islands` })),
      initial: "small",
    },
  ],
  create: ({ sea }, randomInt) => create(sea as SeaId, randomInt).puzzle,
  isPuzzle,
  isAction: isCount,
  start,
  apply,
  outcome,
  canUndo: () => true,
  moves: ({ moves }) => moves,
  figures: ({ cells, needs, links, counts, moves }) => {
    const has = bridgesPerIsland(cells.length, links, counts);

    return [
      { label: "Moves", value: moves },
      {
        label: "Islands done",
        value: `${needs.filter((need, i) => need === has[i]).length} of ${cells.length}`,
      },
    ];
  },
  Board: BridgesBoard,
  Rules,
});
