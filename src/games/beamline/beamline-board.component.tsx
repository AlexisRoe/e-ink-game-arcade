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
  type Piece,
  partOf,
  partsLeft,
  SIZES,
} from "./beamline.utils";
import { lightLines } from "./beamline-lines.utils";
import {
  CELL,
  DetectorPicture,
  LightPath,
  Picture,
  PiecePicture,
  SourcePicture,
} from "./beamline-pictures.component";

/** Names of the parts on the buttons. */
const PART_NAMES: Readonly<Record<Part, string>> = {
  mirror: "Mirror",
  splitter: "Splitter",
  prism: "Prism",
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
function contentName({ piece, isFixed, isWall, source, wanted, isReached }: CellProps): string {
  if (isWall) return "wall";

  if (source !== null) return `source, shines ${DIRECTION_NAMES[source]}`;

  if (wanted) return `detector for ${wanted} light${isReached ? ", lit" : ""}`;

  return piece ? `${PIECE_NAMES[piece]}${isFixed ? ", fixed" : ""}` : "empty";
}

/** One cell; it is only drawn again when something on it changes. */
const Cell = memo(function Cell(props: CellProps) {
  const { cell, cols, piece, isFixed, isWall, source, wanted, isReached, onTap } = props;

  return (
    <button
      type="button"
      className={isWall ? "wall" : undefined}
      aria-label={`${cellName(cell, cols)}: ${contentName(props)}`}
      onClick={() => onTap(cell)}
    >
      {source !== null && <SourcePicture dir={source} />}
      {wanted && <DetectorPicture kind={wanted} isReached={isReached} />}
      {piece && <PiecePicture piece={piece} isFixed={isFixed} />}
    </button>
  );
});

/** What the parts do to light. */
const Legend = memo(function Legend({ parts }: { parts: string }) {
  return (
    <ul className="legend">
      {parts.includes("mirror") && (
        <li>
          <PiecePicture piece="mirror-up" />
          Turns light
        </li>
      )}
      {parts.includes("splitter") && (
        <li>
          <PiecePicture piece="splitter-up" />
          Turns half of it, lets half through
        </li>
      )}
      {parts.includes("prism") && (
        <li>
          <Picture>
            <path d="M20,40V24" strokeWidth="6" />
            <path d="M20,40V24" stroke="var(--paper)" strokeWidth="2" />
            <LightPath kind="solid" d="M20,20V0" />
            <LightPath kind="dashed" d="M20,20H0" />
            <LightPath kind="dotted" d="M20,20H40" />
            <path d="M20,12L29,27H11z" fill="var(--paper)" strokeWidth="2.5" />
          </Picture>
          Splits light in three
        </li>
      )}
    </ul>
  );
});

/** The grid, the stock of parts and the switch for the light. */
export function BeamlineBoard({
  state,
  over,
  onAction,
}: BoardProps<BeamlineAction, BeamlineState>) {
  const [wanted, setTool] = useState<Part>("mirror");
  const { level, sources, walls, fixed, detectors, solution, placed, isLit } = state;
  const size = SIZES[level];
  const light = useMemo(() => (isLit ? lightOf(state) : null), [state, isLit]);
  const lines = useMemo(() => {
    const stops = new Set([...walls, ...[...sources, ...detectors].map(({ cell }) => cell)]);

    return light ? lightLines(size, light.beams, stops, CELL) : [];
  }, [light, size, walls, sources, detectors]);
  const left = partsLeft(state);
  const stock = new Set(solution.map(({ piece }) => partOf(piece)));
  const tool = stock.has(wanted) ? wanted : (PARTS.find((part) => stock.has(part)) ?? wanted);
  const parts = [...stock, ...fixed.map(({ piece }) => partOf(piece))].toSorted().join(" ");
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
      <aside className="side">
        <Legend parts={parts} />
        {light ? (
          <>
            <p role="status">
              <b>
                {light.reached.length} of {detectors.length} detectors lit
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
            <ToolSwitch
              label="A tap places"
              tools={PARTS.filter((part) => stock.has(part)).map((value) => ({
                value,
                label: `${PART_NAMES[value]}: ${left[value]}`,
              }))}
              value={tool}
              onChange={setTool}
            />
            <button type="button" className="switch" onClick={() => onAction({ type: "light" })}>
              Light on
            </button>
          </>
        )}
      </aside>
    </>
  );
}
