import { seededRandom } from "@/test/random.utils";
import {
  apply,
  goodCells,
  outcome,
  respond,
  start,
  type TicTacToeState,
} from "./tic-tac-toe.utils";

const play = (level: TicTacToeState["level"], cells: number[], first: "X" | "O" = "X") =>
  cells.reduce((state, cell) => apply(state, cell) as TicTacToeState, start({ level, first }));

/** Plays every possible game of X against the perfect app and collects the results. */
function allOutcomes(state: TicTacToeState, seen: Set<string | null>): Set<string | null> {
  const result = outcome(state);

  if (result) return seen.add(result);

  const cells = state.turn === "O" ? goodCells(state) : state.cells.flatMap((m, i) => (m ? [] : i));

  for (const cell of cells) allOutcomes(apply(state, cell) as TicTacToeState, seen);

  return seen;
}

describe("Tic-Tac-Toe", () => {
  it("knows wins, losses and draws", () => {
    expect(outcome(play("friend", [0, 3, 1, 4, 2]))).toBe("won");
    expect(outcome(play("friend", [0, 3, 1, 4, 8, 5]))).toBe("lost");
    expect(outcome(play("friend", [0, 1, 2, 4, 3, 5, 7, 6, 8]))).toBe("draw");
    expect(outcome(play("friend", [0]))).toBeNull();
  });

  it("refuses taken cells", () => {
    expect(apply(play("friend", [0]), 0)).toBeNull();
    expect(apply(play("friend", []), 9)).toBeNull();
  });

  it("completes or blocks a row on the medium level", () => {
    expect(goodCells(play("medium", [0, 3, 1, 4, 8]))).toEqual([5]);
    expect(goodCells(play("medium", [0, 3, 1]))).toEqual([2]);
  });

  it("never loses on the perfect level", () => {
    expect(allOutcomes(play("perfect", []), new Set())).not.toContain("won");
    expect(allOutcomes(play("perfect", [], "O"), new Set())).not.toContain("won");
  });

  it("answers only on its turn", () => {
    const random = seededRandom(1);

    expect(respond(play("easy", []), random)).toBeNull();
    expect(respond(play("easy", [4]), random)).not.toBe(4);
    expect(respond(play("friend", [4]), random)).toBeNull();
  });
});
