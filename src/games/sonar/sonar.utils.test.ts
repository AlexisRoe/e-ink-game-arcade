import { seededRandom } from "@/test/random.utils";
import { create, distance, echo, emptyWater, score, solve, start } from "./sonar.utils";

describe("Sonar", () => {
  it("counts diagonal steps as one", () => {
    expect(distance(0, 80)).toBe(8);
    expect(distance(0, 11)).toBe(2);
    expect(echo([0, 80, 40], 41)).toBe(1);
  });

  it("sets a par that the solver beats and that stays reasonable", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { subs, par } = create(seededRandom(seed));
      const pings = solve(subs);

      expect(pings.length).toBeLessThan(par);
      expect(subs.every((sub) => pings.includes(sub))).toBe(true);
      expect(par).toBeLessThanOrEqual(20);
    }
  }, 30_000);

  it("marks only water that cannot hide a submarine", () => {
    const subs = [10, 40, 77];
    const empty = emptyWater({ subs, par: 9, pings: [0, 80, 44, 8] });

    expect(subs.some((sub) => empty[sub])).toBe(false);
    expect(empty[80]).toBe(true);
  });

  it("scores against the par", () => {
    const state = { ...start({ subs: [1, 2, 3], par: 5 }) };

    expect(score({ ...state, pings: [1, 2, 3, 4, 5] })).toBe(100);
    expect(score({ ...state, pings: [1, 2, 3] })).toBe(120);
    expect(score({ ...state, pings: Array.from({ length: 40 }, (_, i) => i) })).toBe(0);
  });
});
