import { memo } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { cellName, range } from "@/utils/grid.utils";
import { CELLS, echo, emptyWater, SIZE, type SonarState } from "./sonar.utils";

/** Value of the option that marks empty water. */
export const MARKS_ON = "on";

/** Props of {@link Cell}. */
interface CellProps {
  /** Position in the sea. */
  cell: number;
  /** Distance heard here, or null when the cell was not pinged. */
  steps: number | null;
  /** Shows a submarine that was not found. */
  isRevealed: boolean;
  /** No submarine can be here. */
  isEmpty: boolean;
  /** Pings the cell. */
  onTap: (cell: number) => void;
}

/** One cell of the sea; it is only drawn again when it changes. */
const Cell = memo(function Cell({ cell, steps, isRevealed, isEmpty, onTap }: CellProps) {
  const isSub = steps === 0 || isRevealed;
  const text = isSub ? "submarine" : (steps ?? (isEmpty ? "empty water" : "unknown"));

  return (
    <button
      type="button"
      className={steps === 0 ? "pri" : undefined}
      aria-label={`${cellName(cell, SIZE)}: ${text}`}
      onClick={() => onTap(cell)}
    >
      {isSub ? (
        <svg viewBox="0 0 40 40" aria-hidden="true" stroke="currentColor" strokeWidth="2.5">
          <path
            d="M4,25a7,7 0 0 1 7,-7h18a7,7 0 0 1 0,14h-18a7,7 0 0 1 -7,-7z"
            fill="currentColor"
          />
          <path d="M16,18v-6h8v6M20,12v-6h5" fill="none" />
        </svg>
      ) : (
        (steps ?? (isEmpty && <span className="water" />))
      )}
    </button>
  );
});

/** The sea. */
export function SonarBoard({ state, options, over, onAction }: BoardProps<number, SonarState>) {
  const empty = options.marks === MARKS_ON ? emptyWater(state) : [];

  return (
    <BoardGrid cols={SIZE} rows={SIZE} label="Sea" className="framed sonar">
      {range(CELLS).map((cell) => {
        const isPinged = state.pings.includes(cell);

        return (
          <Cell
            key={cell}
            cell={cell}
            steps={isPinged ? echo(state.subs, cell) : null}
            isRevealed={over && !isPinged && state.subs.includes(cell)}
            isEmpty={empty[cell] ?? false}
            onTap={onAction}
          />
        );
      })}
    </BoardGrid>
  );
}
