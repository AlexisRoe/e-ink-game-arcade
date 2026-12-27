import { fireEvent, render, screen } from "@testing-library/react";
import { apply, start, type TallyAction, type TallyPuzzle, type TallyState } from "./tally.utils";
import { TallyBoard } from "./tally-board.component";

/** One token in the first cell, one given in the last row. */
const PUZZLE: TallyPuzzle = { level: "1", tokens: [0, 31], given: [31] };

const show = (...actions: TallyAction[]) => {
  const onAction = vi.fn();
  const state = actions.reduce((now, action) => apply(now, action) as TallyState, start(PUZZLE));
  render(<TallyBoard state={state} options={{}} over={false} onAction={onAction} />);

  return onAction;
};

const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("TallyBoard", () => {
  it("marks cells with the chosen tool", () => {
    const onAction = show();

    tap("Row 1, column 1: open");
    tap("× Free");
    tap("Row 1, column 2: open");
    tap("? Unsure");
    tap("Row 1, column 3: open");

    expect(onAction.mock.calls).toEqual([
      [{ type: "token", cell: 0 }],
      [{ type: "free", cell: 1 }],
      [{ type: "unsure", cell: 2 }],
    ]);
  });

  it("tells given cells apart", () => {
    show();

    expect(screen.getByRole("button", { name: "Row 6, column 2: token, given" })).toHaveClass(
      "given",
    );
  });

  it("shows which numbers are open, reached and exceeded", () => {
    show({ type: "token", cell: 1 });

    expect(screen.getByRole("img", { name: "Column 1: 1" })).toHaveClass("open");
    expect(screen.getByRole("img", { name: "Row 1: 1, reached" })).toHaveClass("full");
    expect(screen.getByRole("img", { name: "Column 2: 1, too many" })).toHaveClass("over");
  });
});
