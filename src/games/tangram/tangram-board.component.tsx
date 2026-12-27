import { memo, useMemo } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { groundOf, shapeOf, type TangramAction, type TangramState } from "./tangram.utils";
import { useTangramBoard } from "./tangram-board.hook";
import { FIGURES } from "./tangram-figures.constants";
import { cornersOf, middleOf, PIECE_NUMBERS } from "./tangram-shapes.utils";
import { pointsText, viewBox, viewOf } from "./tangram-view.utils";

/** Width of the ground a piece is shown on in the tray: the longest edge and some air. */
const TRAY_WIDTH = 6.4;

/** Props of {@link TrayPiece}. */
interface TrayPieceProps {
  /** Number of the piece. */
  piece: number;
  /** Turns by 45°. */
  turn: number;
  /** Lies on its back. */
  isFlipped: boolean;
  /** A tap on the figure lays this piece. */
  isChosen: boolean;
  /** Lies on the figure already. */
  isUsed: boolean;
  /** Chooses the piece. */
  onChoose: (piece: number) => void;
}

/** A piece beside the figure, as it is held. */
const TrayPiece = memo(
  function TrayPiece({ piece, turn, isFlipped, isChosen, isUsed, onChoose }: TrayPieceProps) {
    const shape = shapeOf(piece);
    const corners = cornersOf(shape, { turn, isFlipped, at: [0, 0, 0, 0] });
    const { x, y, width, height } = viewOf(corners);
    const view = {
      x: x + (width - TRAY_WIDTH) / 2,
      y: y + (height - TRAY_WIDTH) / 2,
      width: TRAY_WIDTH,
      height: TRAY_WIDTH,
    };

    return (
      <button
        type="button"
        aria-pressed={isChosen}
        aria-label={`${shape}, piece ${piece + 1}${isUsed ? ", laid" : `, turned ${turn}`}`}
        disabled={isUsed}
        onClick={() => onChoose(piece)}
      >
        {!isUsed && (
          <svg viewBox={viewBox(view)} aria-hidden="true">
            <polygon points={pointsText(corners)} fill="currentColor" />
          </svg>
        )}
      </button>
    );
  },
  // The handler only sets local state, so an older one does the same.
  (before, after) =>
    before.turn === after.turn &&
    before.isFlipped === after.isFlipped &&
    before.isChosen === after.isChosen &&
    before.isUsed === after.isUsed,
);

/** The outline with the laid pieces, the tray, and the buttons for the chosen piece. */
export function TangramBoard({ state, over, onAction }: BoardProps<TangramAction, TangramState>) {
  const { figure, laid } = state;
  const ground = useMemo(() => groundOf(figure), [figure]);
  const view = useMemo(() => viewOf(ground.flat()), [ground]);
  const { chosen, holds, isMissed, canFlip, onTap, choose, turn, flip, hint } = useTangramBoard(
    state,
    view,
    onAction,
  );
  const count = laid.filter(Boolean).length;

  return (
    <>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset has a size of its own */}
      <div className="board-area tangram" role="group" aria-label="Figure board">
        <button
          type="button"
          className="figure"
          aria-label={`Outline: ${FIGURES[figure]?.name}, ${count} pieces laid`}
          onClick={onTap}
        >
          <svg viewBox={viewBox(view)} aria-hidden="true">
            {ground.map((corners) => (
              <polygon
                key={middleOf(corners).join()}
                className="ground"
                points={pointsText(corners)}
              />
            ))}
            {PIECE_NUMBERS.map((piece) => {
              const pose = laid[piece];

              return (
                pose && (
                  <polygon
                    key={piece}
                    className="laid"
                    points={pointsText(cornersOf(shapeOf(piece), pose))}
                  />
                )
              );
            })}
          </svg>
        </button>
      </div>
      <aside className="side tangram-side">
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be a grid container everywhere */}
        <div className="tray" role="group" aria-label="Pieces">
          {PIECE_NUMBERS.map((piece) => (
            <TrayPiece
              key={piece}
              piece={piece}
              turn={holds[piece]?.turn ?? 0}
              isFlipped={holds[piece]?.isFlipped ?? false}
              isChosen={piece === chosen}
              isUsed={laid[piece] !== null}
              onChoose={choose}
            />
          ))}
        </div>
        <p role="status">{isMissed && <b>It does not fit there.</b>}</p>
        <button type="button" disabled={over || chosen === null} onClick={turn}>
          Turn
        </button>
        <button type="button" disabled={over || !canFlip} onClick={flip}>
          Flip
        </button>
        <button type="button" disabled={over} onClick={hint}>
          Hint
        </button>
      </aside>
    </>
  );
}
