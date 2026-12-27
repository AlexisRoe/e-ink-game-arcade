import { memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellCount, cellName, range } from "@/utils/grid.utils";
import {
  type AllotmentsAction,
  type AllotmentsState,
  contains,
  FIELDS,
  mistakeOf,
  type Plot,
} from "./allotments.utils";

/** Props of {@link Cell}. */
interface CellProps {
  /** Position on the field. */
  cell: number;
  /** Cells per row. */
  cols: number;
  /** Number on it, "?" for a hidden one, or null. */
  clue: string | null;
  /** Sides with a fence and the kind of the fence, as class names. */
  fence: string;
  /** What is wrong with the plot, written into its first cell. */
  mistake: string | null;
  /** First corner of a new plot. */
  isCorner: boolean;
  /** Taps it. */
  onTap: (cell: number) => void;
}

/** One cell; it is only drawn again when it or its fence changes. */
const Cell = memo(function Cell(props: CellProps) {
  const { cell, cols, clue, fence, mistake, isCorner, onTap } = props;
  const notes = [
    clue && `number ${clue}`,
    fence && (fence.includes("wrong") ? "wrong plot" : "fenced"),
    mistake,
    isCorner && "first corner",
  ];

  return (
    <button
      type="button"
      className={[fence, isCorner && "corner"].filter(Boolean).join(" ")}
      aria-label={[cellName(cell, cols), ...notes].filter(Boolean).join(", ")}
      onClick={() => onTap(cell)}
    >
      {clue}
      {mistake && <small>{mistake}</small>}
    </button>
  );
});

/** Class names for the part of the fence on a cell. */
function fenceOf(plot: Plot, isRight: boolean, cols: number, cell: number): string {
  const [x, y] = [cell % cols, Math.floor(cell / cols)];

  return [
    isRight ? "right-plot" : "wrong-plot",
    y === plot.top && "top",
    x === plot.right && "right",
    y === plot.bottom && "bottom",
    x === plot.left && "left",
  ]
    .filter(Boolean)
    .join(" ");
}

/** The field and a short explanation. */
export function AllotmentsBoard({
  state,
  over,
  onAction,
}: BoardProps<AllotmentsAction, AllotmentsState>) {
  const { field, clues, plots } = state;
  const { cols, rows } = FIELDS[field];
  const [corner, setCorner] = useState<number | null>(null);
  const checked = plots.map((plot) => ({ plot, mistake: mistakeOf(state, plot) }));
  const onTap = useStableCallback((cell: number) => {
    if (over) return;

    if (corner !== null) {
      setCorner(null);

      if (cell !== corner) onAction({ type: "fence", from: corner, to: cell });
    } else if (plots.some((plot) => contains(plot, cols, cell))) {
      onAction({ type: "remove", cell });
    } else {
      setCorner(cell);
    }
  });

  return (
    <>
      <BoardGrid cols={cols} rows={rows} label="Field" className="framed allotments">
        {range(cellCount({ cols, rows })).map((cell) => {
          const own = checked.find(({ plot }) => contains(plot, cols, cell));
          const clue = clues.find((one) => one.cell === cell);
          const isFirst = own && cell === own.plot.top * cols + own.plot.left;

          return (
            <Cell
              key={cell}
              cell={cell}
              cols={cols}
              clue={clue ? String(clue.size ?? "?") : null}
              fence={own ? fenceOf(own.plot, own.mistake === null, cols, cell) : ""}
              mistake={isFirst ? own.mistake : null}
              isCorner={cell === corner && !over}
              onTap={onTap}
            />
          );
        })}
      </BoardGrid>
      <aside className="side">
        <p role="status">
          <b>
            {over
              ? "Every plot is right."
              : corner === null
                ? "Tap one corner of a plot."
                : "Now tap the opposite corner."}
          </b>
        </p>
        <p>
          Divide the whole field into rectangles. Each one holds exactly one number: how many cells
          it has.
        </p>
        {clues.some(({ size }) => size === null) && <p>A “?” may have any size from 2.</p>}
        <p>A dashed fence is not right yet. Tap a plot to take its fence away.</p>
      </aside>
    </>
  );
}
