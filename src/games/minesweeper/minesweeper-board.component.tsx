import { memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { ToolSwitch } from "@/features/board/tool-switch.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellName } from "@/utils/grid.utils";
import {
  FIELDS,
  type MinesweeperAction,
  type MinesweeperState,
  minesAround,
} from "./minesweeper.utils";

/** What a cell shows; an open cell shows the number of mines around it. */
type Look = "closed" | "flag" | "wrong-flag" | "mine" | "exploded" | number;

/** What to show in `cell`. All mines are shown at the end. */
export function lookOf(state: MinesweeperState, over: boolean, cell: number): Look {
  const isMine = state.mines?.[cell] ?? false;

  if (state.open[cell]) return isMine ? "exploded" : minesAround(state, cell);

  if (state.flags[cell]) return over && state.mines && !isMine ? "wrong-flag" : "flag";

  return over && isMine ? "mine" : "closed";
}

/** A flag. */
const FLAG = <path d="M13,34h14M18,34v-28l15,8l-15,8" strokeWidth="3" fill="currentColor" />;

/** Pictures of the looks that are no number. */
const PICTURES = {
  flag: FLAG,
  "wrong-flag": (
    <>
      {FLAG}
      <path d="M6,6l28,28m0,-28l-28,28" strokeWidth="3" />
    </>
  ),
  mine: (
    <>
      <circle cx="20" cy="20" r="9" fill="currentColor" />
      <path d="M20,5v30M5,20h30M10,10l20,20m0,-20l-20,20" strokeWidth="3" />
    </>
  ),
};

/** Props of {@link Cell}. */
interface CellProps {
  /** Position on the field. */
  cell: number;
  /** Cells per row. */
  cols: number;
  /** What to show. */
  look: Look;
  /** Digs or flags. */
  onTap: (cell: number) => void;
}

/** One cell; it is only drawn again when its look changes. */
const Cell = memo(function Cell({ cell, cols, look, onTap }: CellProps) {
  const isNumber = typeof look === "number";
  const picture = isNumber || look === "closed" ? null : look === "exploded" ? "mine" : look;

  return (
    <button
      type="button"
      className={isNumber ? "open" : look === "exploded" ? "pri" : "closed"}
      aria-label={`${cellName(cell, cols)}: ${isNumber ? `${look} mines around` : look}`}
      onClick={() => onTap(cell)}
    >
      {isNumber && look > 0 && look}
      {picture && (
        <svg viewBox="0 0 40 40" aria-hidden="true" stroke="currentColor">
          {PICTURES[picture]}
        </svg>
      )}
    </button>
  );
});

/** The mine field and the choice between digging and flagging. */
export function MinesweeperBoard({
  state,
  over,
  onAction,
}: BoardProps<MinesweeperAction, MinesweeperState>) {
  const [tool, setTool] = useState<MinesweeperAction["type"]>("dig");
  const { cols, rows } = FIELDS[state.field];
  const onTap = useStableCallback((cell: number) =>
    // An open number is always dug around, whatever the tool.
    onAction({ type: state.open[cell] ? "dig" : tool, cell }),
  );

  return (
    <>
      <BoardGrid cols={cols} rows={rows} label="Mine field" className="framed minesweeper">
        {state.open.map((_, cell) => (
          <Cell
            // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its position
            key={cell}
            cell={cell}
            cols={cols}
            look={lookOf(state, over, cell)}
            onTap={onTap}
          />
        ))}
      </BoardGrid>
      <aside className="side">
        <ToolSwitch
          label="A tap will"
          tools={[
            { value: "dig", label: "Dig" },
            { value: "flag", label: "Flag" },
          ]}
          value={tool}
          onChange={setTool}
        />
      </aside>
    </>
  );
}
