import { seededRandom } from "@/test/random.utils";
import { create, isPuzzle, press, SIZES, solve } from "./blackout.utils";

/** Lights from text, "#" for on. */
const lights = (text: string) => [...text].map((sign) => sign === "#");

describe("Blackout", () => {
  it("changes a light and its direct neighbours", () => {
    expect(press(3, lights("........."), 4)).toEqual(lights(".#.###.#."));
    expect(press(3, lights("##......."), 0)).toEqual(lights("...#....."));
  });

  it("finds the shortest solution", () => {
    expect(solve({ size: 3, lights: lights(".#.###.#.") })).toEqual([4]);
    expect(solve({ size: 3, lights: lights(".........") })).toEqual([]);
  });

  it.each(SIZES)("makes boards of size %i that can be put out but not at once", (size) => {
    for (let seed = 1; seed <= 40; seed++) {
      const puzzle = create(size, seededRandom(seed));
      const taps = solve(puzzle) ?? [];
      const end = taps.reduce((now, cell) => press(size, now, cell), [...puzzle.lights]);

      expect(taps.length).toBeGreaterThanOrEqual(3);
      expect(end).not.toContain(true);
    }
  });

  it("rejects stored boards without a solution", () => {
    const single = lights("#...............".padEnd(25, "."));

    expect(solve({ size: 5, lights: single })).toBeNull();
    expect(isPuzzle({ size: 5, lights: single })).toBe(false);
  });
});
