import { seededRandom } from "@/test/random.utils";
import {
  apply,
  countOf,
  legalCells,
  other,
  outcome,
  type ReversiPuzzle,
  type ReversiState,
  type Side,
  start,
} from "./reversi.utils";
import { rateMoves, respond } from "./reversi-ai.utils";

const puzzle: ReversiPuzzle = { size: 8, level: "medium", goal: "most", human: 1 };
/** A board from text: "#" is black, "o" is white. */
const board = (text: string) =>
  [...text.replaceAll(/\s/g, "")].map((sign) => (sign === "#" ? 1 : sign === "o" ? 2 : 0));

describe("Reversi", () => {
  it("starts with four moves for black", () => {
    const state = start(puzzle);

    expect(legalCells(8, state.cells, 1)).toEqual([19, 26, 37, 44]);
    expect(apply(state, 0)).toBeNull();

    const next = apply(state, 19) as ReversiState;
    expect([countOf(next.cells, 1), countOf(next.cells, 2), next.turn]).toEqual([4, 1, 2]);
    expect(next.last?.turned).toEqual([27]);
  });

  it("turns discs over in several directions at once", () => {
    const state: ReversiState = {
      ...start({ ...puzzle, size: 6 }),
      cells: board("#..... .o.... ..o... ...... .oo#.. ......").with(
        21,
        0,
      ) as ReversiState["cells"],
    };
    const next = apply({ ...state, turn: 1 }, 21) as ReversiState;

    expect(next.last?.turned.toSorted((a, b) => a - b)).toEqual([7, 14]);
  });

  it("skips a side that cannot play and ends when nobody can", () => {
    const row = "#o....";
    const none = "......";
    const state: ReversiState = {
      ...start({ ...puzzle, size: 6 }),
      cells: board([row, none, row, none, none, none].join("")) as ReversiState["cells"],
    };
    const skipped = apply(state, 2) as ReversiState;
    expect(skipped.turn).toBe(1);
    expect(skipped.last?.isPass).toBe(true);

    const end = apply(skipped, 14) as ReversiState;
    expect(end.turn).toBeNull();
    expect(outcome(end)).toBe("won");
    expect(outcome({ ...end, goal: "fewest" })).toBe("lost");
    expect(outcome({ ...end, human: 2 })).toBe("lost");
    expect(apply(end, 3)).toBeNull();
  });

  it("answers only when it is the tablet's turn, and takes a corner", () => {
    const state = start(puzzle);
    expect(respond(state, seededRandom(1))).toBeNull();
    expect(respond({ ...state, level: "friend", human: 2 }, seededRandom(1))).toBeNull();
    expect(rateMoves({ ...state, level: "friend" })).toEqual([]);

    const cells = board(
      ".o#..... ........ ..oooo.. ..o##o.. ..o##o.. ..oooo.. ........ ........",
    ) as ReversiState["cells"];
    expect(respond({ ...state, cells, human: 2 }, seededRandom(1))).not.toBeNull();
    expect(respond({ ...state, level: "hard", cells, human: 2 }, seededRandom(1))).toBe(0);
  });

  it.each([
    ["medium", "easy"],
    ["hard", "medium"],
  ] as const)("is stronger at %s than at %s", (strong, weak) => {
    let wins = 0;

    for (let seed = 1; seed <= 6; seed++) {
      const random = seededRandom(seed);
      const me = (1 + (seed % 2)) as Side;
      let state = start({ ...puzzle, size: 6, human: me });

      while (state.turn !== null) {
        const level = state.turn === me ? strong : weak;
        const cell = respond({ ...state, level, human: other(state.turn) }, random);
        state = apply(state, cell as number) as ReversiState;
      }

      wins += Number(outcome(state) === "won");
    }

    expect(wins).toBeGreaterThanOrEqual(4);
  });
});
