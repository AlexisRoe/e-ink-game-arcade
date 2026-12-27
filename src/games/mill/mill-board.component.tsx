import { type CSSProperties, memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { Disc } from "@/features/board/disc.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellName } from "@/utils/grid.utils";
import {
  BOARDS,
  countOf,
  type MillAction,
  type MillState,
  moved,
  movesOf,
  type Point,
  QUIET_LIMIT,
  type Side,
} from "./mill.utils";

/** Colours in words. */
const COLOURS = ["free", "black", "white"] as const;

/** Moves without a capture from which on the limit is shown. */
const SHOW_QUIET_FROM = 20;

/** What a point means for the next tap. */
type Role = "target" | "chosen" | "takeable" | "taken" | "last";

/** Props of {@link Spot}. */
interface SpotProps {
  /** Number of the point. */
  point: number;
  /** Column, starting at 0. */
  x: number;
  /** Row, starting at 0. */
  y: number;
  /** Columns of the board. */
  cols: number;
  /** Man on it. */
  man: Point;
  /** What it means now. */
  role: Role | null;
  /** Taps it. */
  onTap: (point: number) => void;
}

/** One point of the board; it is only drawn again when it changes. */
const Spot = memo(function Spot({ point, x, y, cols, man, role, onTap }: SpotProps) {
  const place: CSSProperties = { gridColumn: x + 1, gridRow: y + 1 };

  return (
    <button
      type="button"
      className={role ?? undefined}
      style={place}
      aria-label={`${cellName(y * cols + x, cols)}: ${COLOURS[man]}${role ? `, ${role}` : ""}`}
      onClick={() => onTap(point)}
    >
      {man === 0 ? (
        <svg viewBox="0 0 40 40" aria-hidden="true" stroke="currentColor" strokeWidth="2.5">
          <circle
            cx="20"
            cy="20"
            r={role === "target" ? 8 : 2.5}
            fill={role === "target" ? "var(--paper)" : "currentColor"}
          />
          {role === "taken" && <path d="M10,10L30,30M30,10L10,30" />}
        </svg>
      ) : (
        <Disc side={man} isMarked={role === "last"} />
      )}
      {role === "takeable" && (
        <svg className="cross" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M6,6L34,34M34,6L6,34" stroke="var(--paper)" strokeWidth="8" />
          <path d="M6,6L34,34M34,6L6,34" stroke="var(--ink)" strokeWidth="4" />
        </svg>
      )}
    </button>
  );
});

/** Name of a side for the player. */
function nameOf({ level, human }: MillState, side: Side): string {
  if (level === "friend") return side === 1 ? "Black" : "White";

  return side === human ? "You" : "Tablet";
}

/** What the player has to do next. */
function nextStep(isTaking: boolean, isPlacing: boolean, isChosen: boolean): string {
  if (isTaking) return "Mill! Tap a crossed man to take it.";

  if (isPlacing) return "Place a man on a free point.";

  return isChosen ? "Tap one of the circles to move there." : "Tap the man you want to move.";
}

/** The lines of the board. */
function Lines({ board }: Pick<MillState, "board">) {
  const { points, lines, last } = BOARDS[board];
  const path = (lines as readonly (readonly number[])[])
    .map((line) => {
      const [x1, y1] = points[line[0] as number] ?? [0, 0];
      const [x2, y2] = points[line.at(-1) as number] ?? [0, 0];

      return `M${x1 + 0.5},${y1 + 0.5}L${x2 + 0.5},${y2 + 0.5}`;
    })
    .join("");

  return (
    <svg className="lines" viewBox={`0 0 ${last + 1} ${last + 1}`} aria-hidden="true">
      <path d={path} stroke="currentColor" strokeWidth="0.03" strokeLinecap="square" />
    </svg>
  );
}

/** The board and, beside it, both sides and the next step. */
export function MillBoard({ state, over, onAction }: BoardProps<MillAction, MillState>) {
  const { board, points, hands, turn, last, quiet } = state;
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo] = useState<number | null>(null);
  const { points: places, last: lastCol } = BOARDS[board];
  const hand = turn === null ? 0 : (hands[turn - 1] ?? 0);
  const moves = turn === null || over ? [] : movesOf(board, points, hand, turn);
  // A new position makes the first half of an older move meaningless.
  const origin = moves.some((move) => move.from === from) ? from : null;
  const open = moves.filter((move) => move.from === origin);
  const taking = to === null ? [] : open.filter((move) => move.to === to && move.take !== null);
  const isTaking = taking.length > 0;
  const shown =
    isTaking && turn !== null && to !== null
      ? moved(points, { from: origin, to, take: null }, turn)
      : points;

  const play = (action: MillAction) => {
    setFrom(null);
    setTo(null);
    onAction(action);
  };
  const onTap = useStableCallback((point: number) => {
    if (isTaking) {
      const move = taking.find(({ take }) => take === point);

      if (move) play(move);
      else setTo(null);

      return;
    }

    const move = open.find((one) => one.to === point);

    if (move?.take === null) play(move);
    else if (move) setTo(point);
    else setFrom(point === origin ? null : point);
  });
  const roleOf = (point: number): Role | null => {
    if (isTaking) return taking.some(({ take }) => take === point) ? "takeable" : null;

    if (origin !== null && point === origin) return "chosen";

    if (origin !== null && open.some((move) => move.to === point)) return "target";

    if (last?.take === point && points[point] === 0) return "taken";

    return last?.to === point ? "last" : null;
  };

  return (
    <>
      <BoardGrid cols={lastCol + 1} rows={lastCol + 1} label="Board" className="mill">
        <Lines board={board} />
        {places.map(([x, y], point) => (
          <Spot
            key={`${x},${y}`}
            point={point}
            x={x}
            y={y}
            cols={lastCol + 1}
            man={shown[point] ?? 0}
            role={roleOf(point)}
            onTap={onTap}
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
                <small>
                  {countOf(points, side)} on the board
                  {hands[side - 1] ? `, ${hands[side - 1]} to place` : ""}
                </small>
              </span>
            </li>
          ))}
        </ul>
        <p role="status">
          <b>
            {turn === null ? "The game is over." : nextStep(isTaking, hand > 0, origin !== null)}
          </b>
        </p>
        {last && last.take !== null && turn !== null && (
          <p>{nameOf(state, turn === 1 ? 2 : 1)} closed a mill and took a man.</p>
        )}
        {quiet >= SHOW_QUIET_FROM && turn !== null && (
          <p>{QUIET_LIMIT - quiet} more moves without a capture are a draw.</p>
        )}
      </aside>
    </>
  );
}
