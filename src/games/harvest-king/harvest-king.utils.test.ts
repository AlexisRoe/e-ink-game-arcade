import { seededRandom } from "@/test/random.utils";
import {
  apply,
  type HarvestKingPuzzle,
  type HarvestKingState,
  isPuzzle,
  type Kingdom,
  LEVELS,
  type Level,
  outcome,
  type Plan,
  reportOf,
  start,
  YEARS,
} from "./harvest-king.utils";
import { create, ruleSimply } from "./harvest-king-create.utils";

const KINGDOM: Kingdom = { people: 10, grain: 12, walls: 1, work: 0 };
const plan = (part: Partial<Plan> = {}): Plan => ({
  farmers: 0,
  guards: 0,
  masons: 0,
  hasFeast: false,
  ...part,
});

describe("Harvest King", () => {
  it.each(Object.keys(LEVELS) as Level[])("makes %s reigns that can be won", (level) => {
    for (let seed = 1; seed <= 8; seed++) {
      const puzzle = create(level, YEARS, seededRandom(seed));
      let state: HarvestKingState = start(puzzle);

      for (const one of puzzle.solution) {
        if (outcome(state)) break;

        const year = puzzle.years[state.year] ?? { harvest: 0, raid: 0 };
        // The way that sets the target never lets anybody go hungry.
        expect(reportOf(state, year, one)?.starved).toBe(0);
        state = apply(state, one) as HarvestKingState;
      }

      expect(outcome(state)).toBe("won");
      expect(isPuzzle(puzzle)).toBe(true);

      if (level !== "easy") {
        for (const farmers of [2, 4, 6]) {
          expect(outcome(ruleSimply(puzzle, farmers, true))).toBe("lost");
        }
      }
    }
  });

  it("feeds the people and stores the rest", () => {
    const report = reportOf(KINGDOM, { harvest: 3, raid: 0 }, plan({ farmers: 4 }));

    expect(report).toMatchObject({ harvested: 12, built: 6, starved: 0, raided: 0 });
    expect(report?.after).toEqual({ people: 10, grain: 14, walls: 1, work: 6 });
  });

  it("keeps raiders out with walls, new ones included, and guards", () => {
    const year = { harvest: 1, raid: 5 };

    expect(reportOf(KINGDOM, year, plan())?.raided).toBe(4);
    expect(reportOf(KINGDOM, year, plan({ masons: 3, guards: 3 }))?.raided).toBe(0);
    expect(reportOf(KINGDOM, year, plan({ masons: 5 }))?.newWalls).toBe(1);
  });

  it("loses people to hunger and holds feasts only with enough grain", () => {
    const hungry = reportOf({ ...KINGDOM, grain: 3 }, { harvest: 1, raid: 0 }, plan());
    expect(hungry?.starved).toBe(7);
    expect(hungry?.after).toMatchObject({ people: 3, grain: 0 });

    const year = { harvest: 4, raid: 0 };
    const feast = reportOf(KINGDOM, year, plan({ farmers: 1, hasFeast: true }));
    expect(feast?.after).toMatchObject({ people: 11, grain: 1 });
    expect(reportOf(KINGDOM, year, plan({ hasFeast: true }))).toBeNull();
    expect(reportOf(KINGDOM, year, plan({ farmers: 11 }))).toBeNull();
  });

  it("ends when the time is over, nobody is left or the cathedral stands", () => {
    const puzzle: HarvestKingPuzzle = {
      years: Array.from({ length: YEARS }, () => ({ harvest: 1, raid: 0 })),
      sight: YEARS,
      target: 15,
      solution: [plan(), plan({ farmers: 5 })],
    };
    const first = apply(start(puzzle), plan()) as HarvestKingState;
    expect(outcome(first)).toBeNull();
    expect(outcome(apply(first, plan({ farmers: 5 })) as HarvestKingState)).toBe("won");
    expect(outcome({ ...first, year: YEARS })).toBe("lost");
    expect(outcome({ ...first, people: 0 })).toBe("lost");
    expect(apply({ ...first, people: 0 }, plan())).toBeNull();
    expect(isPuzzle(puzzle)).toBe(true);
    expect(isPuzzle({ ...puzzle, target: 99 })).toBe(false);
  });
});
