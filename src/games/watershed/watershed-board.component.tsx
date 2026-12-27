import { memo, type ReactNode, useEffect, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { ToolSwitch } from "@/features/board/tool-switch.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellName, ORTHOGONAL, stepFrom } from "@/utils/grid.utils";
import { LAND, type WatershedAction, type WatershedState } from "./watershed.utils";

/** Time between two steps of the water in milliseconds; slow enough for an e-ink refresh. */
export const FLOW_INTERVAL_MS = 1000;

/** Sides of a tile in the order of `ORTHOGONAL`. */
const SIDES = ["top", "right", "bottom", "left"] as const;

/** What stands on a tile. */
type Place = "spring" | "field" | "village";

/** Pictures of the places on a 40 × 40 area. */
const PLACES: Readonly<Record<Place, ReactNode>> = {
  spring: (
    <path d="M20,5c8,11 11,15 11,20a11,11 0 0 1 -22,0c0,-5 3,-9 11,-20z" fill="currentColor" />
  ),
  field: (
    <path
      d="M20,36v-24M20,14c-1,-5 0,-7 0,-10M20,20c-7,0 -9,-4 -9,-9c6,0 9,3 9,9c0,-6 3,-9 9,-9c0,5 -2,9 -9,9M20,30c-7,0 -9,-4 -9,-9c6,0 9,3 9,9c0,-6 3,-9 9,-9c0,5 -2,9 -9,9"
      fill="none"
      strokeWidth="2.5"
    />
  ),
  village: (
    <path d="M3,21l10,-10l10,10v14h-20zM23,35h14v-18l-7,-8l-6,7" fill="none" strokeWidth="3" />
  ),
};

/** Waves on a tile under water. */
const WAVES = (
  <path
    d="M8,15q4,-5 8,0t8,0t8,0M8,25q4,-5 8,0t8,0t8,0"
    fill="none"
    strokeWidth="2.5"
    strokeLinecap="round"
  />
);

/** A picture of a place, or waves. */
function Picture({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" stroke="currentColor">
      {children}
    </svg>
  );
}

/** Props of {@link Tile}. */
interface TileProps {
  /** Position on the land. */
  cell: number;
  /** Height of the ground. */
  height: number;
  /** Difference to the height at the start. */
  change: number;
  /** Sides on which the ground drops, separated by spaces. */
  cliffs: string;
  /** What stands on it, or null. */
  place: Place | null;
  /** Under water. */
  isWet: boolean;
  /** Raises or digs. */
  onTap: (cell: number) => void;
}

/** One tile; it is only drawn again when it or an edge of it changes. */
const Tile = memo(function Tile({ cell, height, change, cliffs, place, isWet, onTap }: TileProps) {
  const changed = change === 0 ? "" : change > 0 ? ", raised" : ", dug";

  return (
    <button
      type="button"
      className={[`height-${height}`, cliffs, isWet && "wet"].filter(Boolean).join(" ")}
      aria-label={`${cellName(cell, LAND.cols)}: ${place ?? "land"}, height ${height}${changed}${isWet ? ", wet" : ""}`}
      onClick={() => onTap(cell)}
    >
      {place ? <Picture>{PLACES[place]}</Picture> : isWet && <Picture>{WAVES}</Picture>}
      {change !== 0 && !isWet && <b>{change > 0 ? `+${change}` : `−${-change}`}</b>}
      <span>{height}</span>
    </button>
  );
});

/** What stands on `cell`. */
function placeOf({ spring, fields, village }: WatershedState, cell: number): Place | null {
  if (cell === spring) return "spring";

  if (fields.includes(cell)) return "field";

  return cell === village ? "village" : null;
}

/** Sides of `cell` on which the ground drops, as class names. */
function cliffsOf(heights: readonly number[], cell: number): string {
  return SIDES.filter((_, index) => {
    const other = stepFrom(LAND, cell, ORTHOGONAL[index] ?? [0, 0]);

    return other !== null && (heights[other] ?? 0) < (heights[cell] ?? 0);
  }).join(" ");
}

/** What the pictures mean and how water runs. */
function Legend() {
  return (
    <ul className="legend">
      <li>
        <Picture>{PLACES.spring}</Picture>Water starts here
      </li>
      <li>
        <Picture>{PLACES.field}</Picture>Must get water
      </li>
      <li>
        <Picture>{PLACES.village}</Picture>Will be flooded: keep it dry
      </li>
      <li>Water spreads to every tile beside it that is not higher.</li>
    </ul>
  );
}

/** The land, the choice between raising and digging, and the rain. */
export function WatershedBoard({
  state,
  over,
  onAction,
}: BoardProps<WatershedAction, WatershedState>) {
  const [tool, setTool] = useState<"raise" | "dig">("dig");
  const { heights, startHeights, wet, phase } = state;
  const onTap = useStableCallback((cell: number) => onAction({ type: tool, cell }));

  // biome-ignore lint/correctness/useExhaustiveDependencies: every step changes the wet tiles, which starts the next timer
  useEffect(() => {
    if (phase !== "rain" || over) return;

    const timer = setTimeout(() => onAction({ type: "flow" }), FLOW_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [phase, over, wet, onAction]);

  return (
    <>
      <BoardGrid cols={LAND.cols} rows={LAND.rows} label="Land" className="framed watershed">
        {heights.map((height, cell) => (
          <Tile
            // biome-ignore lint/suspicious/noArrayIndexKey: a tile is its position
            key={cell}
            cell={cell}
            height={height}
            change={height - (startHeights[cell] ?? height)}
            cliffs={cliffsOf(heights, cell)}
            place={placeOf(state, cell)}
            isWet={wet.includes(cell)}
            onTap={onTap}
          />
        ))}
      </BoardGrid>
      <aside className="side">
        <Legend />
        {phase === "plan" ? (
          <>
            <ToolSwitch
              label="A tap will"
              tools={[
                { value: "dig", label: "Dig −1" },
                { value: "raise", label: "Raise +1" },
              ]}
              value={tool}
              onChange={setTool}
            />
            <button type="button" className="rain" onClick={() => onAction({ type: "rain" })}>
              Let it rain
            </button>
          </>
        ) : (
          <p role="status">
            <b>{over ? "The rain is over." : "It rains…"}</b>
          </p>
        )}
      </aside>
    </>
  );
}
