import { seededRandom } from "@/test/random.utils";
import { cellCount } from "@/utils/grid.utils";
import {
  type AllotmentsPuzzle,
  type AllotmentsState,
  apply,
  create,
  FIELDS,
  type FieldName,
  isPuzzle,
  mistakeOf,
  outcome,
  plotBetween,
  solve,
  start,
} from "./allotments.utils";

/** Two rows of six per number: only lying plots fit. */
const puzzle: AllotmentsPuzzle = {
  field: "small",
  clues: [0, 6, 12, 18, 24, 30].map((cell) => ({ cell, size: 6 })),
};
const fence = (state: AllotmentsState, from: number, to: number) =>
  apply(state, { type: "fence", from, to }) as AllotmentsState;

/** Counts all ways to divide a field, without any of the solver's rules. */
function countWays({ field, clues }: AllotmentsPuzzle): number {
  const { cols, rows, largest } = FIELDS[field];
  const taken = new Array<boolean>(cols * rows).fill(false);
  const place = (): number => {
    const cell = taken.indexOf(false);

    if (cell < 0) return 1;

    let ways = 0;

    for (let bottom = Math.floor(cell / cols); bottom < rows; bottom++) {
      for (let right = cell % cols; right < cols; right++) {
        const plot = plotBetween(cols, cell, bottom * cols + right);
        const cells = [];

        for (let y = plot.top; y <= plot.bottom; y++) {
          for (let x = plot.left; x <= plot.right; x++) cells.push(y * cols + x);
        }

        if (cells.length > largest || cells.some((one) => taken[one])) continue;

        if (mistakeOf({ field, clues }, plot)) continue;

        for (const one of cells) taken[one] = true;

        ways += place();

        for (const one of cells) taken[one] = false;
      }
    }

    return ways;
  };

  return place();
}

describe("Allotments", () => {
  it.each(Object.keys(FIELDS) as FieldName[])("divides %s fields that can be solved", (field) => {
    for (let seed = 1; seed <= 8; seed++) {
      const made = create(field, seed % 2 === 0, seededRandom(seed));
      const plots = solve(made) ?? [];
      const end = plots.reduce(
        (state, cells) => fence(state, cells[0] as number, cells.at(-1) as number),
        start(made),
      );
      expect(plots.flat()).toHaveLength(cellCount(FIELDS[field]));
      expect(outcome(end)).toBe("won");
      expect(isPuzzle(made)).toBe(true);
    }
  });

  it("makes fields with exactly one solution, also with hidden numbers", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const made = create("small", seed % 2 === 0, seededRandom(seed));

      expect(made.clues.some(({ size }) => size === null)).toBe(seed % 2 === 0);
      expect(countWays(made)).toBe(1);
    }
  });

  it("says what is wrong with a plot", () => {
    const check = (from: number, to: number) => mistakeOf(puzzle, plotBetween(6, from, to));

    expect(check(0, 5)).toBeNull();
    expect(check(5, 0)).toBeNull();
    expect(check(0, 3)).toBe("4 of 6");
    expect(check(0, 7)).toBe("2 numbers");
    expect(check(1, 3)).toBe("no number");
    expect(mistakeOf({ ...puzzle, clues: [{ cell: 0, size: null }] }, plotBetween(6, 0, 1))).toBe(
      null,
    );
  });

  it("replaces crossed fences and takes fences away", () => {
    const one = fence(start(puzzle), 0, 3);
    expect(fence(one, 6, 11).plots).toHaveLength(2);
    expect(fence(one, 2, 9).plots).toEqual([plotBetween(6, 2, 9)]);
    expect(apply(one, { type: "remove", cell: 2 })?.plots).toEqual([]);
    expect(apply(one, { type: "remove", cell: 5 })).toBeNull();
    expect(apply(one, { type: "fence", from: 4, to: 4 })).toBeNull();
    expect(apply(one, { type: "fence", from: 4, to: 36 })).toBeNull();
  });

  it("rejects stored fields without a clear solution", () => {
    expect(isPuzzle(puzzle)).toBe(true);
    expect(isPuzzle({ ...puzzle, clues: puzzle.clues.slice(1) })).toBe(false);
    expect(isPuzzle({ ...puzzle, field: "huge" })).toBe(false);
  });
});
