import { type MouseEvent, useState } from "react";
import {
  type Hold,
  isSamePose,
  outcome,
  pieceAt,
  piecesOf,
  settle,
  shapeOf,
  type TangramAction,
  type TangramState,
} from "./tangram.utils";
import { middleOf, PIECE_NUMBERS, type Point, type Pose, TURNS } from "./tangram-shapes.utils";
import { type Bounds, keepInView, tapToPoint } from "./tangram-view.utils";

/** The point a piece was put on, which can differ from where it settled. */
interface Aim {
  /** The point. */
  readonly middle: Point;
  /** Where the piece settled; after undo or a hint the aim is out of date. */
  readonly pose: Pose;
}

/** The selected piece, and what taps and buttons do with it. */
export function useTangramBoard(
  state: TangramState,
  view: Bounds,
  onAction: (action: TangramAction) => void,
) {
  // Pieces in the order in which they were touched: the last one lies on top.
  const [order, setOrder] = useState<readonly number[]>(PIECE_NUMBERS);
  const [selected, setSelected] = useState<number | null>(null);
  const [aim, setAim] = useState<Aim | null>(null);
  const isOver = outcome(state) !== null;

  /** Puts a piece somewhere and remembers where it was meant to be. */
  const put = (piece: number, hold: Hold, middle: Point) => {
    const pose = settle(state, piece, hold, middle);
    setAim({ middle, pose });
    onAction({ type: "place", piece, ...pose });
  };

  /** Turns or flips the selected piece where it lies, without wandering off by snapping. */
  const change = (next: (hold: Hold) => Hold) => {
    if (selected === null || isOver) return;

    const pose = state.poses[selected] as Pose;
    const middle =
      aim && isSamePose(aim.pose, pose) ? aim.middle : middleOf(piecesOf(state)[selected] ?? []);
    put(selected, next(pose), middle);
  };
  const turn = (steps: number) =>
    change(({ turn: now, isFlipped }) => ({ turn: (now + steps + TURNS) % TURNS, isFlipped }));

  /** Turns the selected piece, selects another one, or moves the selected one to a free place. */
  const onTap = (event: MouseEvent<HTMLElement>) => {
    if (isOver) return;

    const box = event.currentTarget.getBoundingClientRect();
    const point = tapToPoint(view, box, [event.clientX, event.clientY]);
    const hit = pieceAt(state, point, order);

    if (hit !== null && hit === selected) turn(1);
    else if (hit !== null) {
      setSelected(hit);
      setAim(null);
      setOrder([...order.filter((piece) => piece !== hit), hit]);
    } else if (selected !== null) {
      put(selected, state.poses[selected] as Pose, keepInView(view, point));
    }
  };

  return {
    order,
    selected: isOver ? null : selected,
    canFlip: selected !== null && shapeOf(selected) === "parallelogram",
    onTap,
    turnLeft: () => turn(-1),
    turnRight: () => turn(1),
    flip: () => change(({ turn: now, isFlipped }) => ({ turn: now, isFlipped: !isFlipped })),
    hint: () => {
      setSelected(null);
      onAction({ type: "hint" });
    },
  };
}
