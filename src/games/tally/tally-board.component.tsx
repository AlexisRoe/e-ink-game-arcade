import { Fragment, memo, type ReactNode, useMemo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { ToolSwitch } from "@/features/board/tool-switch.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellName } from "@/utils/grid.utils";
import {
  LEVELS,
  type Line,
  linesOf,
  type Mark,
  type TallyAction,
  type TallyState,
} from "./tally.utils";

/** Pictures of the marks; they differ in shape. */
const PICTURES: Readonly<Record<Mark, ReactNode>> = {
  token: <circle cx="20" cy="20" r="12" fill="currentColor" />,
  free: <path d="M14,14l12,12m0,-12l-12,12" strokeWidth="2.5" />,
  unsure: <path d="M14,14a6,6 0 1 1 9,5q-3,2 -3,5M20,27v4" strokeWidth="3.5" />,
};

/** Props of {@link Cell}. */
interface CellProps {
  /** Position on the grid. */
  cell: number;
  /** Cells per row. */
  cols: number;
  /** What is known about it. */
  mark: Mark | null;
  /** It was shown from the start. */
  isGiven: boolean;
  /** Marks the cell. */
  onTap: (cell: number) => void;
}

/** One cell; it is only drawn again when its mark changes. */
const Cell = memo(function Cell({ cell, cols, mark, isGiven, onTap }: CellProps) {
  return (
    <button
      type="button"
      className={isGiven ? "given" : undefined}
      aria-label={`${cellName(cell, cols)}: ${mark ?? "open"}${isGiven ? ", given" : ""}`}
      onClick={() => onTap(cell)}
    >
      {mark && (
        <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor">
          {PICTURES[mark]}
        </svg>
      )}
    </button>
  );
});

/** How the tokens of a line compare with its number. */
type Progress = "open" | "full" | "over";

/** What the look of a number means, for screen readers. */
const PROGRESS_TEXT: Readonly<Record<Progress, string>> = {
  open: "",
  full: ", reached",
  over: ", too many",
};

/** Compares the marked tokens of a line with its number. */
function progressOf({ cells, count }: Line, marks: TallyState["marks"]): Progress {
  const marked = cells.filter((cell) => marks[cell] === "token").length;

  if (marked === count) return "full";

  return marked > count ? "over" : "open";
}

/** Props of {@link LineNumber}. */
interface LineNumberProps {
  /** Position in words, e.g. "Row 2". */
  name: string;
  /** Tokens in the line. */
  count: number;
  /** How far it is. */
  progress: Progress;
}

/** The number of a row or column: struck through when reached, boxed when exceeded. */
const LineNumber = memo(function LineNumber({ name, count, progress }: LineNumberProps) {
  return (
    <span
      className={`number ${progress}`}
      role="img"
      aria-label={`${name}: ${count}${PROGRESS_TEXT[progress]}`}
    >
      <span>{count}</span>
    </span>
  );
});

/** The grid with its numbers and the choice of marks. */
export function TallyBoard({ state, onAction }: BoardProps<TallyAction, TallyState>) {
  const [tool, setTool] = useState<Mark>("token");
  const { level, tokens, given, marks } = state;
  const { cols, rows } = LEVELS[level];
  const lines = useMemo(() => linesOf({ level, tokens }), [level, tokens]);
  const onTap = useStableCallback((cell: number) => onAction({ type: tool, cell }));

  return (
    <>
      <BoardGrid cols={cols + 1} rows={rows + 1} label="Token field" className="tally">
        <span />
        {lines.cols.map((line, x) => (
          <LineNumber
            key={line.cells[0]}
            name={`Column ${x + 1}`}
            count={line.count}
            progress={progressOf(line, marks)}
          />
        ))}
        {lines.rows.map((line, y) => (
          <Fragment key={line.cells[0]}>
            <LineNumber
              name={`Row ${y + 1}`}
              count={line.count}
              progress={progressOf(line, marks)}
            />
            {line.cells.map((cell) => (
              <Cell
                key={cell}
                cell={cell}
                cols={cols}
                mark={marks[cell] ?? null}
                isGiven={given.includes(cell)}
                onTap={onTap}
              />
            ))}
          </Fragment>
        ))}
      </BoardGrid>
      <aside className="side">
        <ToolSwitch
          label="A tap marks"
          tools={[
            { value: "token", label: "● Token" },
            { value: "free", label: "× Free" },
            { value: "unsure", label: "? Unsure" },
          ]}
          value={tool}
          onChange={setTool}
        />
      </aside>
    </>
  );
}
