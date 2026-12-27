import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import {
  apply,
  groundOf,
  parkedPoses,
  piecesOf,
  solutionOf,
  start,
  type TangramAction,
  type TangramState,
} from "./tangram.utils";
import { TangramBoard } from "./tangram-board.component";
import { middleOf, type Point } from "./tangram-shapes.utils";
import { viewOf } from "./tangram-view.utils";

/** Pixels per unit of the figure in these tests. */
const SCALE = 100;

const PARKED = piecesOf({ poses: parkedPoses("rectangle") });
const VIEW = viewOf([...groundOf("rectangle"), ...PARKED].flat());
const BOX = { left: 0, top: 0, width: VIEW.width * SCALE, height: VIEW.height * SCALE };
const SOLUTION = solutionOf("rectangle");

/** The board with the rules behind it. */
function Round({ actions }: { actions: TangramAction[] }) {
  const [state, setState] = useState(() => start({ figure: "rectangle" }));

  return (
    <>
      <TangramBoard
        state={state}
        options={{}}
        over={false}
        onAction={(action) => {
          actions.push(action);
          setState((now) => (apply(now, action) as TangramState | null) ?? now);
        }}
      />
      <button type="button" onClick={() => setState(start({ figure: "rectangle" }))}>
        Reset
      </button>
    </>
  );
}

const show = () => {
  const actions: TangramAction[] = [];
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(BOX as DOMRect);
  render(<Round actions={actions} />);

  return actions;
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const tapAt = ([x, y]: Point) =>
  fireEvent.click(button(/^Rectangle/), {
    clientX: (x - VIEW.x) * SCALE,
    clientY: (y - VIEW.y) * SCALE,
  });
const middleOfParked = (piece: number) => middleOf(PARKED[piece] ?? []);

describe("TangramBoard", () => {
  afterEach(() => vi.restoreAllMocks());

  it("selects, turns and moves a piece, which goes to the nearest corner", () => {
    const actions = show();
    const target = middleOf(groundOf("rectangle")[0] ?? []);
    const turns = SOLUTION[0]?.turn ?? 0;

    tapAt(target);
    expect(actions).toEqual([]);

    tapAt(middleOfParked(0));
    expect(button(/^Rectangle/)).toHaveAccessibleName(/large selected$/);

    for (let turn = 0; turn < turns; turn++) click(/Turn right/);

    tapAt([target[0] + 0.4, target[1] - 0.3]);

    expect(actions).toHaveLength(turns + 1);
    expect(actions.at(-1)).toEqual({ type: "place", piece: 0, ...SOLUTION[0] });
    expect(button(/^Rectangle: 1 of 7 pieces fit/)).toBeVisible();
  });

  it("turns the selected piece with a tap, and stays in place all around", () => {
    const actions = show();
    const middle = middleOfParked(0);
    tapAt(middle);

    for (let turn = 0; turn < 8; turn++) tapAt(middle);

    expect(actions).toHaveLength(8);
    expect(actions.map((action) => action.type === "place" && action.turn)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 0,
    ]);
    click(/Turn left/);
    expect(actions.at(-1)).toMatchObject({ turn: 7 });
  });

  it("turns a piece where it lies after an undo", () => {
    const actions = show();
    tapAt(middleOfParked(0));
    tapAt([4, -2]);
    click("Reset");
    click(/Turn right/);

    const last = actions.at(-1);
    const poses = parkedPoses("rectangle").map((pose, piece) =>
      piece === 0 && last?.type === "place" ? last : pose,
    );
    const [x, y] = middleOf(piecesOf({ poses })[0] ?? []);

    expect(Math.abs(x - middleOfParked(0)[0])).toBeLessThan(0.15);
    expect(Math.abs(y - middleOfParked(0)[1])).toBeLessThan(0.15);
  });

  it("flips only the parallelogram", () => {
    const actions = show();
    expect(button("Flip")).toBeDisabled();

    tapAt(middleOfParked(5));
    expect(button("Flip")).toBeDisabled();

    tapAt(middleOfParked(6));
    click("Flip");
    expect(actions).toMatchObject([{ piece: 6, turn: 0, isFlipped: true }]);
  });

  it("is done after seven hints", () => {
    show();

    for (let hint = 0; hint < 7; hint++) click("Hint");

    expect(button("Rectangle: 7 of 7 pieces fit")).toBeVisible();
    expect(button(/Turn left/)).toBeDisabled();
  });
});
