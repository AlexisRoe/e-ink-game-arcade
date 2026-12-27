import { memo } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { Disc } from "@/features/board/disc.component";
import { cellName } from "@/utils/grid.utils";
import { type Cell, countOf, legalCells, type ReversiState, type Side } from "./reversi.utils";

/** Colours in words. */
const COLOURS = ["empty", "black", "white"] as const;

/** Props of {@link Square}. */
interface SquareProps {
  /** Position on the board. */
  cell: number;
  /** Cells per row. */
  size: number;
  /** Disc on it. */
  disc: Cell;
  /** The player can play here. */
  isLegal: boolean;
  /** The last disc was played here. */
  isLast: boolean;
  /** The last move turned this disc over. */
  isTurned: boolean;
  /** Plays here. */
  onTap: (cell: number) => void;
}

/** One cell; it is only drawn again when it changes. */
const Square = memo(function Square(props: SquareProps) {
  const { cell, size, disc, isLegal, isLast, isTurned, onTap } = props;
  const notes = [isLegal && "possible", isLast && "last move", isTurned && "turned"];

  return (
    <button
      type="button"
      className={isLast ? "last" : undefined}
      aria-label={[`${cellName(cell, size)}: ${COLOURS[disc]}`, ...notes]
        .filter(Boolean)
        .join(", ")}
      onClick={() => onTap(cell)}
    >
      {disc !== 0 && <Disc side={disc} isMarked={isTurned} />}
      {isLegal && (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="3.5" fill="currentColor" />
        </svg>
      )}
    </button>
  );
});

/** Name of a side for the player. */
function nameOf({ level, human }: ReversiState, side: Side): string {
  if (level === "friend") return side === 1 ? "Black" : "White";

  return side === human ? "You" : "Tablet";
}

/** Says whose turn it is. */
function turnText(state: ReversiState, side: Side): string {
  return state.level !== "friend" && side === state.human
    ? "Your turn"
    : `${nameOf(state, side)} to play`;
}

/** What just happened, in one or two sentences. */
function lastMoveText(state: ReversiState): string | null {
  const { last } = state;

  if (!last) return null;

  const { side, turned, isPass } = last;
  const move = `${nameOf(state, side)} turned ${turned.length} ${turned.length === 1 ? "disc" : "discs"}.`;
  const blocked = nameOf(state, side === 1 ? 2 : 1);

  return isPass ? `${move} ${blocked} cannot play and is skipped.` : move;
}

/** The board, the number of discs and the last move. */
export function ReversiBoard({ state, over, onAction }: BoardProps<number, ReversiState>) {
  const { size, cells, turn, last, goal } = state;
  const legal = turn === null || over ? [] : legalCells(size, cells, turn);

  return (
    <>
      <BoardGrid cols={size} rows={size} label="Board" className="framed reversi">
        {cells.map((disc, cell) => (
          <Square
            // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its position
            key={cell}
            cell={cell}
            size={size}
            disc={disc}
            isLegal={legal.includes(cell)}
            isLast={last?.cell === cell}
            isTurned={last?.turned.includes(cell) ?? false}
            onTap={onAction}
          />
        ))}
      </BoardGrid>
      <aside className="side">
        <ul className="sides">
          {([1, 2] as const).map((side) => (
            <li key={side} className={turn === side ? "active" : undefined}>
              <Disc side={side} />
              <span>
                {nameOf(state, side)}
                <b>{countOf(cells, side)}</b>
              </span>
            </li>
          ))}
        </ul>
        <p role="status">
          <b>{turn === null ? "The game is over." : turnText(state, turn)}</b>
        </p>
        <p>{lastMoveText(state) ?? "Black starts. Dots show where you can play."}</p>
        <p>{goal === "most" ? "Most discs win." : "Fewest discs win!"}</p>
      </aside>
    </>
  );
}
