import { fireEvent, render, screen } from "@testing-library/react";
import {
  apply,
  type BeamlineAction,
  type BeamlinePuzzle,
  type BeamlineState,
  start,
} from "./beamline.utils";
import { BeamlineBoard } from "./beamline-board.component";

/** A prism in the middle of the way sends dashed light up. */
const PUZZLE: BeamlinePuzzle = {
  mode: "journey",
  stage: 5,
  size: "small",
  sources: [{ cell: 16, dir: 1 }],
  walls: [47],
  darks: [22],
  portals: [44, 45],
  fixed: [{ cell: 40, piece: "splitter-up" }],
  detectors: [{ cell: 3, kind: "dashed" }],
  solution: [{ cell: 19, piece: "prism" }],
};

const show = (...actions: BeamlineAction[]) => {
  const onAction = vi.fn();
  const state = actions.reduce((now, one) => apply(now, one) as BeamlineState, start(PUZZLE));
  const { container } = render(
    <BeamlineBoard state={state} options={{}} over={false} onAction={onAction} />,
  );

  return { onAction, container };
};

const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("BeamlineBoard", () => {
  it("places the only part of the stock without choosing it first", () => {
    const { onAction, container } = show();

    tap("Row 3, column 4: empty");
    tap("Light on");
    tap("Hint");
    tap("Show solution");
    expect(onAction).toHaveBeenCalledTimes(3);
    tap("End the round?");

    expect(screen.getByText(/New: the prism/)).toBeVisible();
    expect(onAction.mock.calls).toEqual([
      [{ type: "tap", cell: 19, part: "prism" }],
      [{ type: "light" }],
      [{ type: "hint" }],
      [{ type: "solve" }],
    ]);
    expect(container.querySelector(".beams")).toBeNull();
  });

  it("names what stands on the grid", () => {
    show();

    for (const name of [
      "Row 3, column 1: source, shines right",
      "Row 6, column 8: wall",
      "Row 3, column 7: dark sensor",
      "Row 6, column 5: portal",
      "Row 6, column 1: splitter, leaning right, fixed",
      "Row 1, column 4: detector for dashed light",
    ])
      expect(screen.getByRole("button", { name })).toBeVisible();
  });

  it("shows every kind of light and the way back to planning", () => {
    const { onAction, container } = show(
      { type: "tap", cell: 19, part: "prism" },
      { type: "light" },
    );

    expect(container.querySelectorAll(".beams .light")).toHaveLength(3);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 1 detectors lit, 1 dark touched");
    expect(
      screen.getByRole("button", { name: "Row 1, column 4: detector for dashed light, lit" }),
    ).toBeVisible();

    tap("Back to planning");

    expect(onAction).toHaveBeenCalledWith({ type: "plan" });
  });
});
