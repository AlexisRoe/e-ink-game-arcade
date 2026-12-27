import { memo } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { cellName } from "@/utils/grid.utils";
import { type Player, SIZE, type TicTacToeState, winningLine } from "./tic-tac-toe.utils";

/** Props of {@link Cell}. */
interface CellProps {
  /** Position on the board. */
  cell: number;
  /** Mark in the cell. */
  mark: Player | null;
  /** Part of the completed row. */
  isWinning: boolean;
  /** Puts a mark here. */
  onTap: (cell: number) => void;
}

/** One cell; it is only drawn again when its mark changes. */
const Cell = memo(function Cell({ cell, mark, isWinning, onTap }: CellProps) {
  return (
    <button
      type="button"
      className={isWinning ? "pri" : undefined}
      aria-label={`${cellName(cell, SIZE)}: ${mark ?? "empty"}`}
      onClick={() => onTap(cell)}
    >
      {mark && (
        <svg
          viewBox="0 0 40 40"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
        >
          {mark === "X" ? (
            <path d="M10,10l20,20m0,-20l-20,20" />
          ) : (
            <circle cx="20" cy="20" r="11" />
          )}
        </svg>
      )}
    </button>
  );
});

/** Board of three by three cells. */
export function TicTacToeBoard({ state, over, onAction }: BoardProps<number, TicTacToeState>) {
  const line = winningLine(state.cells);

  return (
    <>
      <BoardGrid cols={SIZE} rows={SIZE} label="Board" className="tic-tac-toe">
        {state.cells.map((mark, cell) => (
          <Cell
            // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its position
            key={cell}
            cell={cell}
            mark={mark}
            isWinning={line?.includes(cell) ?? false}
            onTap={onAction}
          />
        ))}
      </BoardGrid>
      {state.level === "friend" && !over && (
        <aside className="side">
          <p>
            Next: <b>{state.turn}</b>
          </p>
        </aside>
      )}
    </>
  );
}
