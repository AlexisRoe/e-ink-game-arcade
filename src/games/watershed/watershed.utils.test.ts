import { seededRandom } from "@/test/random.utils";
import {
  apply,
  create,
  isPuzzle,
  isSolvableWith,
  isSolved,
  LAND,
  LEVELS,
  type Level,
  outcome,
  STONES,
  start,
  stepsOf,
  TILES,
  type WatershedPuzzle,
  type WatershedState,
} from "./watershed.utils";

/** High land whose first row is given. */
const valley = (row: number[]) => [...row, ...new Array<number>(TILES - row.length).fill(3)];
const puzzle: WatershedPuzzle = {
  heights: valley([2, 2, 1, 1, 0, 1, 0, 0]),
  spring: 0,
  fields: [2, 3, 4],
  village: 5,
};
const rainOn = (state: WatershedState) => {
  let next = apply(state, { type: "rain" }) as WatershedState;

  while (!outcome(next)) next = apply(next, { type: "flow" }) as WatershedState;

  return next;
};

describe("Watershed", () => {
  it.each(Object.keys(LEVELS) as Level[])("makes %s land that fits its level", (level) => {
    for (let seed = 1; seed <= 40; seed++) {
      const { puzzle: land, solution } = create(level, seededRandom(seed));
      expect(isPuzzle(land)).toBe(true);
      expect(isSolvableWith(land, LEVELS[level] - 1)).toBe(false);
      expect(solution.length).toBeLessThanOrEqual(STONES);
      // Doing nothing floods the village, which lies low like the fields.
      const wet = stepsOf(land.heights, land.spring).flat();
      expect(wet).toContain(land.village);
      expect(land.fields.every((field) => wet.includes(field))).toBe(false);
      expect([land.village, ...land.fields].map((cell) => land.heights[cell])).toEqual([
        0, 0, 0, 0,
      ]);

      const planned = solution.reduce(
        (state, action) => apply(state, action) as WatershedState,
        start(land),
      );
      expect(outcome(rainOn(planned))).toBe("won");
    }
  });

  it("spreads over level and lower ground, but never up", () => {
    expect(stepsOf(puzzle.heights, 0)).toEqual([[0], [1], [2], [3], [4]]);

    const flat = new Array<number>(TILES).fill(1);
    expect(stepsOf(flat, 0).flat()).toHaveLength(TILES);
    expect(stepsOf(flat, 0)[1]).toEqual([1, LAND.cols]);
  });

  it("agrees with itself: what is solved wins in the rain, and nothing else", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { puzzle: land } = create("easy", seededRandom(seed));

      for (const heights of [land.heights, land.heights.map((h) => Math.max(0, h - 1))]) {
        const variant = { ...land, heights };
        expect(outcome(rainOn(start(variant)))).toBe(isSolved(variant) ? "won" : "lost");
      }
    }
  });

  it("wins with wet fields and a dry village", () => {
    expect(outcome(rainOn(start(puzzle)))).toBe("won");
  });

  it("loses when a field stays dry or the village is flooded", () => {
    const dammed = apply(start(puzzle), { type: "raise", cell: 1 }) as WatershedState;
    expect(outcome(rainOn(dammed))).toBe("lost");

    const flooded = rainOn(start({ ...puzzle, village: 4, fields: [1, 2, 3] }));
    expect(outcome(flooded)).toBe("lost");
    expect(apply(flooded, { type: "flow" })).toBeNull();
  });

  it("limits what stones can do", () => {
    const state = start(puzzle);

    expect(apply(state, { type: "dig", cell: 0 })).toBeNull();
    expect(apply(state, { type: "dig", cell: 5 })).toBeNull();
    expect(apply(state, { type: "dig", cell: 6 })).toBeNull();
    expect(apply(state, { type: "raise", cell: LAND.cols })).toBeNull();
    expect(apply(state, { type: "flow" })).toBeNull();

    let used = state;

    for (let i = 0; i < STONES; i++) {
      used = apply(used, { type: "dig", cell: LAND.cols + i }) as WatershedState;
    }

    expect(used.stones).toBe(0);
    expect(apply(used, { type: "raise", cell: 6 })).toBeNull();
  });
});
