import { range } from "@/utils/grid.utils";
import { GROUND, SPEED, VIEW, WORLD } from "./defender.constants";
import type { DefenderState } from "./defender.types";
import { Picture, type PictureName } from "./defender-pictures.component";
import { distance, isInView, wrap } from "./defender-world.utils";

/** Size of a cell in the picture. */
const CELL = 40;

/** Columns in view. */
const VIEW_COLS = VIEW.behind + 1 + VIEW.ahead;

/** Size of a cell on the scanner. */
const DOT = 10;

/** Height of a row on the scanner. */
const DOT_ROW = 7;

/** Props of the views of the world. */
interface WorldProps {
  /** Position to show. */
  state: DefenderState;
}

/** Outline of the mountains over `cols` columns from the left edge of the view on. */
function hillPath(hills: readonly number[], shipX: number, cols: number, cell: number): string {
  const row = cell === CELL ? CELL : DOT_ROW;
  const points = range(cols + 2).map((i) => {
    const height = hills[wrap(shipX + i - VIEW.behind - 1)] ?? 0;

    return `${(i - 0.5) * cell},${(WORLD.rows - height - 0.1) * row}`;
  });

  return `M${points.join("L")}`;
}

/** The part of the world around the ship, which stays near the left edge. */
export function Field({ state }: WorldProps) {
  const { ship, foes, people, shots, beam, blasts, hills } = state;
  const left = (x: number) => (distance(ship.x, x) + VIEW.behind) * CELL;
  const draw = (name: PictureName, id: number, x: number, y: number) => (
    <g key={`${name}-${id}`} transform={`translate(${left(x)} ${y * CELL})`}>
      <Picture name={name} />
    </g>
  );
  const visible = <T extends { x: number }>(things: readonly T[]) =>
    things.filter(({ x }) => isInView(ship.x, x));
  const isAboard = people.some(({ status }) => status === "aboard");

  return (
    <svg
      className="field"
      viewBox={`0 0 ${VIEW_COLS * CELL} ${WORLD.rows * CELL}`}
      aria-hidden="true"
    >
      <path
        d={hillPath(hills, ship.x, VIEW_COLS, CELL)}
        fill="none"
        stroke="var(--mid)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {visible(people)
        .filter(({ status }) => status !== "aboard")
        .map(({ id, x, y, status }) => draw("person", id, x, status === "carried" ? y + 0.8 : y))}
      {visible(foes).map(({ id, kind, x, y }) => draw(kind, id, x, y))}
      {visible(shots).map(({ id, x, y, dx, dy }) =>
        draw(dx === 0 && dy === 0 ? "mine" : "shot", id, x, y),
      )}
      {beam && isInView(ship.x, beam.x) && (
        <line
          x1={left(beam.x) + CELL}
          x2={left(beam.x) + CELL / 2 + beam.length * CELL}
          y1={(beam.y + 0.56) * CELL}
          y2={(beam.y + 0.56) * CELL}
          stroke="var(--ink)"
          strokeWidth="5"
          strokeDasharray="26 5"
        />
      )}
      {visible(blasts).map(({ id, x, y }) => draw("blast", id, x, y))}
      <g transform={`translate(${(VIEW.behind + 0.5) * CELL} ${ship.y * CELL})`}>
        <g transform={`translate(${-CELL / 2} 0)`}>
          <Picture name="ship" />
          <path
            d={ship.speed > SPEED.min ? "M-2,16h-16M-2,21h-24" : "M-2,18h-10"}
            stroke="var(--ink)"
            strokeWidth="3"
          />
        </g>
        {isAboard && (
          <g transform={`translate(${-CELL / 2} ${CELL * 0.6}) scale(1 0.8)`}>
            <Picture name="person" />
          </g>
        )}
        {ship.shield > 0 && (
          <circle
            cy={CELL / 2}
            r={CELL * 0.62}
            fill="none"
            stroke="var(--ink)"
            strokeWidth="2.5"
            strokeDasharray="6 5"
          />
        )}
      </g>
      <line
        x2={VIEW_COLS * CELL}
        y1={(GROUND + 1) * CELL - 1}
        y2={(GROUND + 1) * CELL - 1}
        stroke="var(--ink)"
        strokeWidth="2"
      />
    </svg>
  );
}

/**
 * The whole world in small: squares are enemies, lines are people, the frame is the view. All
 * that is to the right of the frame is still ahead.
 */
export function Scanner({ state }: WorldProps) {
  const { ship, foes, people, hills } = state;
  const left = (x: number) => wrap(x - ship.x + VIEW.behind) * DOT;

  return (
    <svg
      className="scanner"
      preserveAspectRatio="none"
      viewBox={`0 0 ${WORLD.cols * DOT} ${WORLD.rows * DOT_ROW}`}
      aria-hidden="true"
    >
      <path d={hillPath(hills, ship.x, WORLD.cols, DOT)} fill="none" stroke="var(--mid)" />
      {people
        .filter(({ status }) => status !== "aboard")
        .map(({ id, x, y }) => (
          <rect key={id} x={left(x) + 4} y={y * DOT_ROW} width="2" height="7" fill="var(--ink)" />
        ))}
      {foes.map(({ id, kind, x, y }) =>
        kind === "lander" ? (
          <rect key={id} x={left(x) + 2} y={y * DOT_ROW} width="6" height="6" fill="var(--ink)" />
        ) : (
          <rect
            key={id}
            x={left(x) + 2}
            y={y * DOT_ROW + 1}
            width="6"
            height="5"
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth="1.5"
          />
        ),
      )}
      <path d={`M${VIEW.behind * DOT},${ship.y * DOT_ROW}l10,3.5l-10,3.5z`} fill="var(--ink)" />
      <rect
        x="0"
        y="0.75"
        width={VIEW_COLS * DOT}
        height={WORLD.rows * DOT_ROW - 1.5}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="1.5"
      />
    </svg>
  );
}
