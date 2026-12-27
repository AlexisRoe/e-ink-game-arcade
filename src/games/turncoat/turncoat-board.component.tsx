import { memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellName } from "@/utils/grid.utils";
import { PieceArt } from "./piece.component";
import {
  type Capture,
  isStuck,
  type Piece,
  pieceCount,
  SIZE,
  type TurncoatState,
  targetsOf,
} from "./turncoat.utils";

/** Props of {@link Cell}. */
interface CellProps {
  /** Position on the board. */
  cell: number;
  /** Piece on it, or null. */
  piece: Piece | null;
  /** Frame around the cell, or null. */
  mark: "selected" | "target" | null;
  /** Selects or captures. */
  onTap: (cell: number) => void;
}

/** One cell; it is only drawn again when its piece or frame changes. */
const Cell = memo(function Cell({ cell, piece, mark, onTap }: CellProps) {
  const isDark = (Math.floor(cell / SIZE) + (cell % SIZE)) % 2 === 1;

  return (
    <button
      type="button"
      className={[isDark && "dark", mark].filter(Boolean).join(" ")}
      aria-label={`${cellName(cell, SIZE)}: ${piece ?? "empty"}${mark ? `, ${mark}` : ""}`}
      onClick={() => onTap(cell)}
    >
      {piece && <PieceArt piece={piece} />}
    </button>
  );
});

/** The chess board. */
export function TurncoatBoard({ state, over, onAction }: BoardProps<Capture, TurncoatState>) {
  const [picked, setPicked] = useState<number | null>(null);
  // An undo or a new round can leave the picked cell empty.
  const selected = picked !== null && state.cells[picked] && !over ? picked : null;
  const targets = selected === null ? [] : targetsOf(state, selected);
  const onTap = useStableCallback((cell: number) => {
    if (selected !== null && targets.includes(cell)) {
      onAction({ from: selected, to: cell });
      setPicked(null);
    } else {
      setPicked(cell === selected || !state.cells[cell] ? null : cell);
    }
  });

  return (
    <>
      <BoardGrid cols={SIZE} rows={SIZE} label="Chess board" className="framed turncoat">
        {state.cells.map((piece, cell) => (
          <Cell
            // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its position
            key={cell}
            cell={cell}
            piece={piece}
            mark={cell === selected ? "selected" : targets.includes(cell) ? "target" : null}
            onTap={onTap}
          />
        ))}
      </BoardGrid>
      <aside className="side">
        <p>
          <b>{pieceCount(state)}</b> {over ? "left" : "left, only one may remain."}
        </p>
        {!over && isStuck(state) && (
          <p role="status">
            <b>No capture is left.</b> Take moves back, or give up in the menu.
          </p>
        )}
      </aside>
    </>
  );
}
