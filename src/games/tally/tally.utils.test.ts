import { seededRandom } from "@/test/random.utils";
import { cellCount, range } from "@/utils/grid.utils";
import {
  apply,
  create,
  isPuzzle,
  LEVEL_IDS,
  LEVELS,
  type LevelId,
  linesOf,
  outcome,
  solve,
  start,
  type TallyAction,
  type TallyPuzzle,
  type TallyState,
} from "./tally.utils";

/** Puzzles tried per level. */
const SEEDS = range(40);

/** Number of solutions, found by trying every cell without the rule of the solver. */
function countSolutions(puzzle: TallyPuzzle): number {
  const { cols, rows } = LEVELS[puzzle.level];
  const lines = linesOf(puzzle);
  const rowLeft = lines.rows.map(({ count }) => count);
  const colLeft = lines.cols.map(({ count }) => count);

  const search = (cell: number): number => {
    if (cell === cols * rows) return colLeft.every((left) => left === 0) ? 1 : 0;

    const [x, y] = [cell % cols, Math.floor(cell / cols)];
    const isRowEnd = x === cols - 1;
    let found = 0;

    for (const token of [0, 1]) {
      if (puzzle.given.includes(cell) && puzzle.tokens.includes(cell) !== (token === 1)) continue;

      rowLeft[y] = (rowLeft[y] ?? 0) - token;
      colLeft[x] = (colLeft[x] ?? 0) - token;

      if ((rowLeft[y] ?? 0) >= 0 && (colLeft[x] ?? 0) >= 0 && (!isRowEnd || rowLeft[y] === 0)) {
        found += search(cell + 1);
      }

      rowLeft[y] = (rowLeft[y] ?? 0) + token;
      colLeft[x] = (colLeft[x] ?? 0) + token;
    }

    return found;
  };

  return search(0);
}

const play = (state: TallyState, ...actions: TallyAction[]): TallyState =>
  actions.reduce((now, action) => apply(now, action) as TallyState, state);

describe("the grids of Tally", () => {
  it.each(LEVEL_IDS)("can always be solved by counting on level %s", (level: LevelId) => {
    for (const seed of SEEDS) {
      const puzzle = create(level, seededRandom(seed));

      expect(solve(puzzle)).toEqual(puzzle.tokens);
      expect(puzzle.given.length).toBeLessThanOrEqual(LEVELS[level].mostGiven);
      expect(isPuzzle(puzzle)).toBe(true);
    }
  });

  it("have exactly one solution, and more without any one of the given cells", () => {
    for (const seed of SEEDS) {
      const puzzle = create("1", seededRandom(seed));
      expect(countSolutions(puzzle)).toBe(1);

      for (const cell of puzzle.given) {
        const fewer = { ...puzzle, given: puzzle.given.filter((one) => one !== cell) };
        expect(countSolutions(fewer)).toBeGreaterThan(1);
      }
    }
  });

  it("are refused from storage when they are broken", () => {
    const puzzle = create("1", seededRandom(1));
    const all = range(cellCount(LEVELS[1]));

    expect(isPuzzle({ ...puzzle, level: "6" })).toBe(false);
    expect(isPuzzle({ ...puzzle, tokens: [36] })).toBe(false);
    expect(isPuzzle({ ...puzzle, given: [0, 0] })).toBe(false);
    expect(isPuzzle({ ...puzzle, given: all })).toBe(false);
    // Two tokens on a diagonal could as well be on the other one.
    expect(isPuzzle({ level: "1", tokens: [0, 7], given: [] })).toBe(false);
  });
});

describe("marking cells", () => {
  const puzzle = create("1", seededRandom(2));
  const begin = start(puzzle);
  const cell = begin.marks.indexOf(null);

  it("sets, replaces and clears a mark", () => {
    const marked = play(begin, { type: "token", cell });
    expect(marked.marks[cell]).toBe("token");

    const replaced = play(marked, { type: "unsure", cell });
    expect(replaced.marks[cell]).toBe("unsure");

    const cleared = play(replaced, { type: "unsure", cell });
    expect(cleared.marks).toEqual(begin.marks);
    expect(cleared.moves).toBe(3);
  });

  it("leaves given cells alone and knows its edges", () => {
    for (const given of puzzle.given)
      expect(apply(begin, { type: "free", cell: given })).toBeNull();

    expect(apply(begin, { type: "free", cell: 36 })).toBeNull();
  });

  it("wins with the right tokens only, whatever else is marked", () => {
    const hidden = puzzle.tokens.filter((token) => !puzzle.given.includes(token));
    const free = range(36).find(
      (one) => !puzzle.tokens.includes(one) && !puzzle.given.includes(one),
    ) as number;
    const almost = play(
      begin,
      { type: "token", cell: free },
      ...hidden.map((token) => ({ type: "token", cell: token }) as const),
    );
    expect(outcome(almost)).toBeNull();
    expect(outcome(play(almost, { type: "unsure", cell: free }))).toBe("won");
  });
});
