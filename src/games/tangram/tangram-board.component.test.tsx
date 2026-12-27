import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { apply, solutionOf, start, type TangramAction, type TangramState } from "./tangram.utils";
import { TangramBoard } from "./tangram-board.component";

/** Pixels per unit of the figure in these tests. */
const SCALE = 100;

/** The rectangle is 8 × 4 with a margin of half a unit. */
const BOX = { left: 0, top: 0, width: 9 * SCALE, height: 5 * SCALE } as DOMRect;

/** The board with the rules behind it. */
function Round({ actions }: { actions: TangramAction[] }) {
  const [state, setState] = useState(() => start({ figure: "rectangle" }));

  return (
    <TangramBoard
      state={state}
      options={{}}
      over={false}
      onAction={(action) => {
        actions.push(action);
        setState((now) => (apply(now, action) as TangramState | null) ?? now);
      }}
    />
  );
}

const show = () => {
  const actions: TangramAction[] = [];
  render(<Round actions={actions} />);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(BOX);

  return actions;
};

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const tapAt = (x: number, y: number) =>
  fireEvent.click(screen.getByRole("button", { name: /^Outline/ }), {
    clientX: (x + 0.5) * SCALE,
    clientY: (y + 0.5) * SCALE,
  });

describe("TangramBoard", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lays the chosen piece at the nearest corner, and takes it back as it was", () => {
    const actions = show();
    const [first] = solutionOf("rectangle");

    for (let turn = 0; turn < (first?.turn ?? 0); turn++) click("Turn");

    const x = first?.at[0] ?? 0;
    tapAt(x === 0 ? 1.4 : 6.6, 1.4);

    expect(actions).toEqual([{ type: "lay", piece: 0, ...first }]);
    expect(screen.getByRole("button", { name: "large, piece 1, laid" })).toBeDisabled();

    tapAt(x === 0 ? 1 : 7, 1);

    expect(actions.at(-1)).toEqual({ type: "lift", piece: 0 });
    expect(
      screen.getByRole("button", { name: `large, piece 1, turned ${first?.turn}` }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("says when a piece does not fit", () => {
    const actions = show();

    // A square on its corner has no place at the edge of a rectangle.
    click(/^square/);
    click("Turn");
    tapAt(0, 0);

    expect(actions).toEqual([]);
    expect(screen.getByRole("status")).toHaveTextContent("It does not fit there.");
  });

  it("flips only the parallelogram", () => {
    show();
    expect(screen.getByRole("button", { name: "Flip" })).toBeDisabled();

    click(/^parallelogram/);
    const shape = () =>
      screen.getByRole("button", { name: /^parallelogram/ }).querySelector("polygon")?.outerHTML;
    const before = shape();
    click("Flip");

    expect(shape()).not.toBe(before);
  });

  it("is done after seven hints", () => {
    show();

    for (let hint = 0; hint < 7; hint++) click("Hint");

    expect(screen.getByRole("button", { name: "Outline: Rectangle, 7 pieces laid" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Turn" })).toBeDisabled();
  });
});
