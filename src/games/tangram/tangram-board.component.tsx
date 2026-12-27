import { memo, useMemo } from "react";
import type { BoardProps } from "@/arcade/game.types";
import {
  fittingPieces,
  groundOf,
  parkedPoses,
  piecesOf,
  type TangramAction,
  type TangramState,
} from "./tangram.utils";
import { useTangramBoard } from "./tangram-board.hook";
import { FIGURES } from "./tangram-figures.constants";
import { PIECES, type Point } from "./tangram-shapes.utils";
import { pointsText, viewBox, viewOf } from "./tangram-view.utils";

/** The figure as one light area: every part is drawn with a line first, then all without. */
const Ground = memo(function Ground({ ground }: { ground: readonly (readonly Point[])[] }) {
  return ["edge", "ground"].map((layer) => (
    <g key={layer} className={layer}>
      {ground.map((corners) => (
        <polygon key={pointsText(corners)} points={pointsText(corners)} />
      ))}
    </g>
  ));
});

/** What a tap does now. */
function Help({ hasSelected }: { hasSelected: boolean }) {
  return (
    <p>
      {hasSelected
        ? "Tap a place to move the piece there. Tap the piece to turn it."
        : "Tap a piece to select it."}
    </p>
  );
}

/** The figure with the pieces on it and beside it, and the buttons for the selected piece. */
export function TangramBoard({ state, over, onAction }: BoardProps<TangramAction, TangramState>) {
  const { figure } = state;
  const ground = useMemo(() => groundOf(figure), [figure]);
  const view = useMemo(
    () => viewOf([...ground, ...piecesOf({ poses: parkedPoses(figure) })].flat()),
    [figure, ground],
  );
  const { order, selected, canFlip, onTap, turnLeft, turnRight, flip, hint } = useTangramBoard(
    state,
    view,
    onAction,
  );
  const pieces = piecesOf(state);
  const isIdle = over || selected === null;

  return (
    <>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset has a size of its own */}
      <div className="board-area tangram" role="group" aria-label="Figure board">
        <button
          type="button"
          className="table"
          aria-label={`${FIGURES[figure]?.name}: ${fittingPieces(state).length} of ${PIECES.length} pieces fit${selected === null ? "" : `, ${PIECES[selected]} selected`}`}
          onClick={onTap}
        >
          <svg viewBox={viewBox(view)} aria-hidden="true">
            <Ground ground={ground} />
            {order.map((piece) => (
              <polygon
                key={piece}
                className={piece === selected ? "piece selected" : "piece"}
                points={pointsText(pieces[piece] ?? [])}
              />
            ))}
          </svg>
        </button>
      </div>
      <aside className="side tangram-side">
        <Help hasSelected={selected !== null} />
        <button type="button" disabled={isIdle} onClick={turnLeft}>
          ↺ Turn left
        </button>
        <button type="button" disabled={isIdle} onClick={turnRight}>
          ↻ Turn right
        </button>
        <button type="button" disabled={isIdle || !canFlip} onClick={flip}>
          Flip
        </button>
        <button type="button" className="hint" disabled={over} onClick={hint}>
          Hint
        </button>
      </aside>
    </>
  );
}
