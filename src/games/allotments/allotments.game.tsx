import "./allotments.css";
import { defineGame } from "@/arcade/game.types";
import { cellCount } from "@/utils/grid.utils";
import {
  apply,
  coveredCount,
  create,
  FIELDS,
  type FieldName,
  isAction,
  isPuzzle,
  outcome,
  start,
} from "./allotments.utils";
import { AllotmentsBoard } from "./allotments-board.component";

/** Rules of Allotments. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> divide the whole field into rectangular plots. Every plot holds{" "}
        <b>exactly one number, and the number says how many cells the plot has</b>.
      </p>
      <ul>
        <li>
          Tap one corner of a plot, then the opposite one, to put up its fence. A 6, for example,
          can be 6 × 1 or 3 × 2 cells, lying or standing.
        </li>
        <li>Tap a plot to take its fence away. A new fence replaces those it crosses.</li>
        <li>
          A right plot is grey with a solid fence. A dashed fence tells you what is wrong, such as
          “4 of 6” or “2 numbers”.
        </li>
        <li>Every field has exactly one solution, and you never have to guess.</li>
        <li>With “Some hidden”, a “?” stands for a number you have to find out: 2 or more.</li>
      </ul>
      <h3>Two hints</h3>
      <p>
        Start with large numbers and those near an edge: they often fit in one way only. And look
        for cells that only a single number can reach, because they must belong to it.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "field",
      legend: "Field",
      choices: (Object.keys(FIELDS) as FieldName[]).map((value) => ({
        value,
        label: `${FIELDS[value].cols} × ${FIELDS[value].rows}`,
      })),
      initial: "small",
    },
    {
      id: "numbers",
      legend: "Numbers",
      choices: [
        { value: "all", label: "All shown" },
        { value: "some", label: "Some hidden" },
      ],
      initial: "all",
    },
  ],
  create: ({ field, numbers }, randomInt) =>
    create(field as FieldName, numbers === "some", randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  canUndo: () => true,
  moves: ({ moves }) => moves,
  figures: (state) => [
    { label: "Cells fenced", value: `${coveredCount(state)} of ${cellCount(FIELDS[state.field])}` },
    { label: "Plots", value: `${state.plots.length} of ${state.clues.length}` },
  ],
  Board: AllotmentsBoard,
  Rules,
});
