import { memo, useMemo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { ToolSwitch } from "@/features/board/tool-switch.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellName } from "@/utils/grid.utils";
import {
  type BeamlineAction,
  type BeamlineState,
  type Kind,
  lightOf,
  PARTS,
  type Part,
  PIECES,
  type Piece,
  partOf,
  partsLeft,
  SIZES,
} from "./beamline.utils";
import { lightLines } from "./beamline-lines.utils";
import {
  CELL,
  DarkPicture,
  DetectorPicture,
  LightPath,
  PiecePicture,
  PortalPicture,
  SourcePicture,
} from "./beamline-pictures.component";
import { NEWS } from "./beamline-stages.constants";

/** Names of the parts on the buttons. */
const PART_NAMES: Readonly<Record<Part, string>> = {
  mirror: "Mirror",
  splitter: "Splitter",
  prism: "Prism",
  "filter-solid": "Filter",
  "filter-dashed": "Filter",
  "filter-dotted": "Filter",
};

/** Names of the directions of a source. */
const DIRECTION_NAMES = ["up", "right", "down", "left"] as const;

/** Names of the pieces for screen readers. */
const PIECE_NAMES: Readonly<Record<Piece, string>> = {
  "mirror-up": "mirror, leaning right",
  "mirror-down": "mirror, leaning left",
  "splitter-up": "splitter, leaning right",
  "splitter-down": "splitter, leaning left",
  prism: "prism",
  "filter-solid": "filter for solid light",
  "filter-dashed": "filter for dashed light",
  "filter-dotted": "filter for dotted light",
};

/** Props of {@link Cell}. */
interface CellProps {
  /** Position on the grid. */
  cell: number;
  /** Cells per row. */
  cols: number;
  /** The part on it. */
  piece: Piece | null;
  /** The part was there from the start. */
  isFixed: boolean;
  /** Stops light. */
  isWall: boolean;
  /** No light may touch it. */
  isDark: boolean;
  /** Light touches it although it must not. */
  isTouched: boolean;
  /** Light leaves the other portal. */
  isPortal: boolean;
  /** Direction of the source on it, or null. */
  source: number | null;
  /** Light the detector on it needs, or null. */
  wanted: Kind | null;
  /** The detector gets its light. */
  isReached: boolean;
  /** Uses the cell. */
  onTap: (cell: number) => void;
}

/** What is on a cell, in words. */
function contentName(props: CellProps): string {
  const { piece, isFixed, isWall, isDark, isTouched, isPortal, source, wanted, isReached } = props;

  if (isWall) return "wall";

  if (isDark) return `dark sensor${isTouched ? ", touched by light" : ""}`;

  if (isPortal) return "portal";

  if (source !== null) return `source, shines ${DIRECTION_NAMES[source]}`;

  if (wanted) return `detector for ${wanted} light${isReached ? ", lit" : ""}`;

  return piece ? `${PIECE_NAMES[piece]}${isFixed ? ", fixed" : ""}` : "empty";
}

/** One cell; it is only drawn again when something on it changes. */
const Cell = memo(function Cell(props: CellProps) {
  const { cell, cols, piece, isFixed, isWall, source, wanted, isReached, onTap } = props;
  const { isDark, isTouched, isPortal } = props;

  return (
    <button
      type="button"
      className={isWall ? "wall" : undefined}
      aria-label={`${cellName(cell, cols)}: ${contentName(props)}`}
      onClick={() => onTap(cell)}
    >
      {isDark && <DarkPicture isTouched={isTouched} />}
      {isPortal && <PortalPicture />}
      {source !== null && <SourcePicture dir={source} />}
      {wanted && <DetectorPicture kind={wanted} isReached={isReached} />}
      {piece && <PiecePicture piece={piece} isFixed={isFixed} />}
    </button>
  );
});

/** A part of the stock on its button. */
const StockLabel = memo(function StockLabel({ part, left }: { part: Part; left: number }) {
  return (
    <span className="stock">
      <PiecePicture piece={PIECES.find((piece) => partOf(piece) === part) ?? "prism"} />
      {PART_NAMES[part]}: {left}
    </span>
  );
});

/** Ends the round, so it needs a second tap. Any move in between resets it. */
function SolveButton({ onSolve }: { onSolve: () => void }) {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <button
      type="button"
      className="help"
      onClick={() => (isAsking ? onSolve() : setIsAsking(true))}
    >
      {isAsking ? "End the round?" : "Show solution"}
    </button>
  );
}

/** The grid, the stock of parts and the switch for the light. */
export function BeamlineBoard({
  state,
  over,
  onAction,
}: BoardProps<BeamlineAction, BeamlineState>) {
  const [wanted, setTool] = useState<Part>("mirror");
  const { sources, walls, darks, portals, fixed, detectors, solution, placed, isLit } = state;
  const size = SIZES[state.size];
  const light = useMemo(() => (isLit ? lightOf(state) : null), [state, isLit]);
  const lines = useMemo(() => {
    const stops = new Set([
      ...walls,
      ...darks,
      ...[...sources, ...detectors].map(({ cell }) => cell),
    ]);

    return light ? lightLines(size, light.beams, stops, CELL) : [];
  }, [light, size, walls, darks, sources, detectors]);
  const left = partsLeft(state);
  const stock = new Set(solution.map(({ piece }) => partOf(piece)));
  const tool = stock.has(wanted) ? wanted : (PARTS.find((part) => stock.has(part)) ?? wanted);
  const onTap = useStableCallback((cell: number) => onAction({ type: "tap", cell, part: tool }));

  return (
    <>
      <BoardGrid cols={size.cols} rows={size.rows} label="Light board" className="framed beamline">
        {placed.map((own, cell) => {
          const given = fixed.find((one) => one.cell === cell);

          return (
            <Cell
              // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its position
              key={cell}
              cell={cell}
              cols={size.cols}
              piece={own ?? given?.piece ?? null}
              isFixed={given !== undefined}
              isWall={walls.includes(cell)}
              isDark={darks.includes(cell)}
              isTouched={light?.touched.includes(cell) ?? false}
              isPortal={portals.includes(cell)}
              source={sources.find((one) => one.cell === cell)?.dir ?? null}
              wanted={detectors.find((one) => one.cell === cell)?.kind ?? null}
              isReached={light?.reached.includes(cell) ?? false}
              onTap={onTap}
            />
          );
        })}
        {light && (
          <svg
            className="beams"
            viewBox={`0 0 ${size.cols * CELL} ${size.rows * CELL}`}
            aria-hidden="true"
            fill="none"
          >
            {lines.map(({ kind, d }) => (
              <LightPath key={kind} kind={kind} d={d} />
            ))}
          </svg>
        )}
      </BoardGrid>
      <aside className="side beamline-side">
        {light ? (
          <>
            <p role="status">
              <b>
                {light.reached.length} of {detectors.length} detectors lit
                {light.touched.length > 0 && `, ${light.touched.length} dark touched`}
              </b>
            </p>
            {!over && (
              <button type="button" className="switch" onClick={() => onAction({ type: "plan" })}>
                Back to planning
              </button>
            )}
          </>
        ) : (
          <>
            {NEWS[state.stage] && <p>{NEWS[state.stage]}</p>}
            <ToolSwitch
              label="A tap places"
              tools={PARTS.filter((part) => stock.has(part)).map((value) => ({
                value,
                label: <StockLabel part={value} left={left[value]} />,
              }))}
              value={tool}
              onChange={setTool}
            />
            <button type="button" className="switch" onClick={() => onAction({ type: "light" })}>
              Light on
            </button>
            <button type="button" className="help" onClick={() => onAction({ type: "hint" })}>
              Hint
            </button>
          </>
        )}
        {!over && (
          <SolveButton
            key={state.moves + state.tries}
            onSolve={() => onAction({ type: "solve" })}
          />
        )}
      </aside>
    </>
  );
}
