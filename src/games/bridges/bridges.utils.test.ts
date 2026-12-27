import { seededRandom } from "@/test/random.utils";
import {
  apply,
  type BridgesState,
  create,
  isBlocked,
  outcome,
  SEA_IDS,
  SEAS,
  start,
} from "./bridges.utils";

describe("Bridges", () => {
  it.each(SEA_IDS)("makes %s seas that their own network solves", (sea) => {
    for (let seed = 1; seed <= 100; seed++) {
      const { puzzle, solution } = create(sea, seededRandom(seed));
      const state = { ...start(puzzle), counts: solution };

      expect(puzzle.cells).toHaveLength(SEAS[sea].islands);
      expect(outcome(state)).toBe("won");
      expect(
        state.links.some(
          (link, i) => (solution[i] ?? 0) > 0 && isBlocked(state.links, solution, link),
        ),
      ).toBe(false);
    }
  });

  // Two pairs of islands around the middle cell 13 of a 9 × 7 sea, whose bridges would cross.
  const crossing = start({ sea: "small", cells: [4, 12, 14, 22], needs: [1, 1, 1, 1] });

  it("goes from none to one to two bridges and back", () => {
    const counts = [0, 1, 2, 3].map(
      (times) =>
        Array.from({ length: times }).reduce<BridgesState>(
          (state) => apply(state, 0) as BridgesState,
          crossing,
        ).counts[0],
    );

    expect(counts).toEqual([0, 1, 2, 0]);
  });

  it("does not let bridges cross", () => {
    expect(crossing.links).toHaveLength(2);
    expect(apply(apply(crossing, 0) as BridgesState, 1)).toBeNull();
  });

  it("needs one connected network", () => {
    const apart = start({ sea: "small", cells: [0, 2, 36, 38], needs: [1, 1, 1, 1] });
    const counts = apart.links.map(({ a, b }) => (b - a === 1 && a !== 1 ? 1 : 0));

    expect(outcome({ ...apart, counts })).toBeNull();
  });
});
