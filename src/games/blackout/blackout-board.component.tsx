import { memo } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { cellName } from "@/utils/grid.utils";
import type { BlackoutState } from "./blackout.utils";

/** Props of {@link Light}. */
interface LightProps {
  /** Position on the board. */
  cell: number;
  /** Lights per row. */
  size: number;
  /** The light is on. */
  isOn: boolean;
  /** Taps the light. */
  onTap: (cell: number) => void;
}

/** One light: a shining bulb on white, or black. It is only drawn again when it changes. */
const Light = memo(function Light({ cell, size, isOn, onTap }: LightProps) {
  return (
    <button
      type="button"
      className={isOn ? "on" : "off"}
      aria-label={`${cellName(cell, size)}: ${isOn ? "on" : "off"}`}
      onClick={() => onTap(cell)}
    >
      {isOn && (
        <svg
          viewBox="0 0 40 40"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M16,25c0,-3 -4,-5 -4,-10a8,8 0 0 1 16,0c0,5 -4,7 -4,10zM16,28.5h8M17.5,32h5" />
          <path d="M20,1v3M8,4l2,2.5M32,4l-2,2.5M4,15h3M33,15h3" />
        </svg>
      )}
    </button>
  );
});

/** The board of lights. */
export function BlackoutBoard({ state, onAction }: BoardProps<number, BlackoutState>) {
  const { size, lights } = state;

  return (
    <BoardGrid cols={size} rows={size} label="Lights" className="blackout">
      {lights.map((isOn, cell) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a light is its position
        <Light key={cell} cell={cell} size={size} isOn={isOn} onTap={onAction} />
      ))}
    </BoardGrid>
  );
}
