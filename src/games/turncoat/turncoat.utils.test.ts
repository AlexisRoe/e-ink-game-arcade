import { seededRandom } from "@/test/random.utils";
import {
  apply,
  CELLS,
  create,
  isStuck,
  outcome,
  PIECE_COUNTS,
  type Piece,
  pieceCount,
  start,
  type TurncoatState,
  targetsOf,
} from "./turncoat.utils";

const board = (pieces: Record<number, Piece>) =>
  start({ cells: Array.from({ length: CELLS }, (_, cell) => pieces[cell] ?? null) });

describe("Turncoat", () => {
  it.each(PIECE_COUNTS)("makes layouts of %i pieces that their solution clears", (count) => {
    for (let seed = 1; seed <= 100; seed++) {
      const { puzzle, solution } = create(count, seededRandom(seed));
      expect(pieceCount(puzzle)).toBe(count);

      const end = solution.reduce(
        (state, capture) => apply(state, capture) as TurncoatState,
        start(puzzle),
      );
      expect(outcome(end)).toBe("won");
    }
  });

  it("turns a piece into what it captured", () => {
    const next = apply(board({ 0: "rook", 4: "knight" }), { from: 0, to: 4 });

    expect(next?.cells[4]).toBe("knight");
    expect(next?.cells[0]).toBeNull();
  });

  it("captures like chess pieces do", () => {
    const targets = (piece: Piece) =>
      targetsOf(
        board({
          12: piece,
          2: "king",
          7: "king",
          6: "king",
          8: "king",
          18: "king",
          1: "king",
          14: "king",
        }),
        12,
      ).toSorted((a, b) => a - b);

    expect(targets("rook")).toEqual([7, 14]);
    expect(targets("bishop")).toEqual([6, 8, 18]);
    expect(targets("queen")).toEqual([6, 7, 8, 14, 18]);
    expect(targets("king")).toEqual([6, 7, 8, 18]);
    expect(targets("knight")).toEqual([1]);
    expect(targets("pawn")).toEqual([6, 8]);
  });

  it("notices when no capture is left", () => {
    expect(isStuck(board({ 0: "pawn", 24: "pawn" }))).toBe(true);
    expect(isStuck(board({ 0: "rook", 4: "pawn" }))).toBe(false);
    expect(isStuck(board({ 0: "rook" }))).toBe(false);
    expect(apply(board({ 0: "pawn", 24: "pawn" }), { from: 0, to: 24 })).toBeNull();
  });
});
