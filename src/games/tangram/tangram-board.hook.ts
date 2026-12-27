import { type MouseEvent, useState } from "react";
import {
  outcome,
  pieceAt,
  shapeOf,
  snap,
  type TangramAction,
  type TangramState,
} from "./tangram.utils";
import { PIECE_NUMBERS, type Pose, TURNS } from "./tangram-shapes.utils";
import { tapToPoint, type View } from "./tangram-view.utils";

/** How a piece is held before it is laid. */
type Hold = Pick<Pose, "turn" | "isFlipped">;

/** A piece as it comes from the tray. */
const UNTURNED: Hold = { turn: 0, isFlipped: false };

/** The chosen piece, how it is turned, and what a tap on the figure does. */
export function useTangramBoard(
  state: TangramState,
  view: View,
  onAction: (action: TangramAction) => void,
) {
  const [wanted, setWanted] = useState(0);
  const [holds, setHolds] = useState<readonly Hold[]>(() => PIECE_NUMBERS.map(() => UNTURNED));
  const [isMissed, setIsMissed] = useState(false);
  // Undo and hints can use up the chosen piece: then the next free one is meant.
  const chosen =
    state.laid[wanted] === null
      ? wanted
      : (PIECE_NUMBERS.find((piece) => state.laid[piece] === null) ?? null);
  const hold = (chosen === null ? undefined : holds[chosen]) ?? UNTURNED;

  /** Changes how a piece is held. */
  const setHold = (piece: number, next: Hold) => {
    setHolds(holds.map((one, index) => (index === piece ? next : one)));
    setIsMissed(false);
  };

  /** Takes back the piece at the tap, or lays the chosen one there. */
  const onTap = (event: MouseEvent<HTMLElement>) => {
    if (outcome(state)) return;

    const box = event.currentTarget.getBoundingClientRect();
    const point = tapToPoint(view, box, [event.clientX, event.clientY]);
    const hit = pieceAt(state, point);

    if (hit !== null) {
      const { turn, isFlipped } = state.laid[hit] ?? UNTURNED;
      setHold(hit, { turn, isFlipped });
      setWanted(hit);
      onAction({ type: "lift", piece: hit });

      return;
    }

    if (chosen === null) return;

    const pose = snap(state, chosen, hold, point);
    setIsMissed(pose === null);

    if (pose) onAction({ type: "lay", piece: chosen, ...pose });
  };

  return {
    chosen,
    holds,
    isMissed,
    canFlip: chosen !== null && shapeOf(chosen) === "parallelogram",
    onTap,
    choose: (piece: number) => {
      setWanted(piece);
      setIsMissed(false);
    },
    turn: () => {
      if (chosen !== null) setHold(chosen, { ...hold, turn: (hold.turn + 1) % TURNS });
    },
    flip: () => {
      if (chosen !== null) setHold(chosen, { ...hold, isFlipped: !hold.isFlipped });
    },
    hint: () => {
      setIsMissed(false);
      onAction({ type: "hint" });
    },
  };
}
