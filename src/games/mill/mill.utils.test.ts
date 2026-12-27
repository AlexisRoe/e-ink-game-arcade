import { seededRandom } from "@/test/random.utils";
import {
  apply,
  BOARD_NAMES,
  BOARDS,
  GEOMETRY,
  type MillAction,
  type MillPuzzle,
  type MillState,
  movesOf,
  other,
  outcome,
  type Point,
  QUIET_LIMIT,
  type Side,
  start,
  takeable,
} from "./mill.utils";
import { respond } from "./mill-ai.utils";

const puzzle: MillPuzzle = { board: "nine", level: "friend", human: 1 };
/** Nine-men position with the given men and none left to place. */
const position = (black: number[], white: number[], extra: Partial<MillState> = {}): MillState => ({
  ...start(puzzle),
  hands: [0, 0],
  points: BOARDS.nine.points.map(
    (_, point): Point => (black.includes(point) ? 1 : white.includes(point) ? 2 : 0),
  ),
  ...extra,
});

describe("Mill", () => {
  it.each(BOARD_NAMES)("has a proper %s board", (name) => {
    const { points, lines } = BOARDS[name];
    const { beside } = GEOMETRY[name];

    for (const line of lines as readonly (readonly number[])[]) {
      const at = line.map((point) => points[point] ?? [0, 0]);
      const isStraight =
        at.every(([x]) => x === at[0]?.[0]) || at.every(([, y]) => y === at[0]?.[1]);
      expect(isStraight).toBe(true);
    }

    for (const [point, next] of beside.entries()) {
      expect(next.length).toBeGreaterThanOrEqual(2);
      expect(next.every((one) => beside[one]?.includes(point))).toBe(true);
    }
  });

  it("places men and takes one after a mill", () => {
    const state = [0, 9, 1, 10].reduce(
      (now, to) => apply(now, { from: null, to, take: null }) as MillState,
      start(puzzle),
    );

    expect(apply(state, { from: null, to: 0, take: null })).toBeNull();
    expect(apply(state, { from: null, to: 2, take: null })).toBeNull();

    const next = apply(state, { from: null, to: 2, take: 9 }) as MillState;
    expect(next.points[9]).toBe(0);
    expect(next.hands).toEqual([6, 7]);
    expect(next.turn).toBe(2);
  });

  it("protects men in mills unless there are no others", () => {
    expect(takeable("nine", position([], [0, 1, 2, 9]).points, 2)).toEqual([9]);
    expect(takeable("nine", position([], [0, 1, 2]).points, 2)).toEqual([0, 1, 2]);
  });

  it("moves along lines, and jumps only with three men", () => {
    const four = position([0, 4, 8, 23], [3, 5, 10, 13]);
    const targets = (state: MillState, from: number) =>
      movesOf(state.board, state.points, 0, 1)
        .filter((move) => move.from === from)
        .map(({ to }) => to);

    expect(targets(four, 0)).toEqual([1, 9]);
    expect(targets(position([0, 4, 8], [3, 5, 10, 13]), 0)).toHaveLength(17);
    expect(targets(position([0, 4, 8], [3, 5, 10, 13], { board: "nine-no-jump" }), 0)).toEqual([
      1, 9,
    ]);
  });

  it("closes a mill again by moving a man of it back, but not by moving within it", () => {
    const state = position([1, 2, 9, 23], [3, 5, 10, 16]);
    expect(movesOf("nine", state.points, 0, 1)).toContainEqual({ from: 9, to: 0, take: 16 });

    const sliding = position([0, 1, 23, 16], [3, 5, 10, 13]);
    expect(movesOf("nine", sliding.points, 0, 1)).toContainEqual({ from: 1, to: 2, take: null });
  });

  it("is won with two men left, or with all men blocked", () => {
    const few = position([1, 2, 9, 23], [3, 5, 16]);
    expect(outcome(apply(few, { from: 9, to: 0, take: 3 }) as MillState)).toBe("won");

    const blocked = position([4, 9, 14, 22, 10], [0, 1, 2, 21], { human: 2 });
    const end = apply(
      { ...blocked, points: blocked.points.with(23, 1).with(22, 0) },
      {
        from: 23,
        to: 22,
        take: null,
      },
    ) as MillState;
    expect(end.winner).toBe(1);
    expect(outcome(end)).toBe("lost");
    expect(apply(end, { from: 0, to: 1, take: null })).toBeNull();
  });

  it("is a draw after a repetition or too many quiet moves", () => {
    const begin = position([0, 4, 8, 23], [3, 5, 12, 19]);
    const move = (from: number, to: number): MillAction => ({ from, to, take: null });
    let state = begin;

    for (let i = 0; state.turn !== null && i < 20; i++) {
      state = apply(
        state,
        [move(0, 9), move(19, 18), move(9, 0), move(18, 19)][i % 4] as MillAction,
      ) as MillState;
    }

    expect(outcome(state)).toBe("draw");
    expect(outcome(apply({ ...begin, quiet: QUIET_LIMIT - 1 }, move(0, 9)) as MillState)).toBe(
      "draw",
    );
  });

  it("wins at once when the tablet can", () => {
    for (const level of ["medium", "hard"] as const) {
      const state = position([1, 2, 9, 23, 20], [3, 12, 16], { level, human: 2 });

      expect(respond(state, seededRandom(1))).toMatchObject({ from: 9, to: 0 });
      expect(respond({ ...state, human: 1 }, seededRandom(1))).toBeNull();
    }
  });

  it("is stronger at medium than at easy", () => {
    let points = 0;

    for (let seed = 1; seed <= 6; seed++) {
      const random = seededRandom(seed);
      const me = (1 + (seed % 2)) as Side;
      let state = start({ board: "six", level: "easy", human: me });

      while (state.turn !== null) {
        const level = state.turn === me ? "medium" : "easy";
        const move = respond({ ...state, level, human: other(state.turn) }, random);
        state = apply(state, move as MillAction) as MillState;
      }

      points += { won: 1, draw: 0.5, lost: 0 }[outcome(state) ?? "lost"];
    }

    expect(points).toBeGreaterThanOrEqual(4);
  });
});
