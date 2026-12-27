import { seededRandom } from "@/test/random.utils";
import {
  apply,
  create,
  fittingPieces,
  groundOf,
  isSamePose,
  LEVEL_IDS,
  outcome,
  pieceAt,
  piecesOf,
  settle,
  shapeOf,
  solutionOf,
  start,
  type TangramState,
} from "./tangram.utils";
import { FIGURES } from "./tangram-figures.constants";
import {
  areaOf,
  cornersOf,
  exactCorners,
  isOverlapping,
  middleOf,
  PIECE_NUMBERS,
  PIECES,
  type Pose,
  sharedArea,
  TURNS,
} from "./tangram-shapes.utils";
import { keepInView, tapToPoint, viewOf } from "./tangram-view.utils";

/** Area of all seven pieces together. */
const WHOLE_AREA = 32;

const ORIGIN = [0, 0, 0, 0] as const;

const place = (piece: number, pose: Pose) => ({ type: "place", piece, ...pose }) as const;

describe("pieces", () => {
  it("keep their area in every turn, and are back after eight", () => {
    for (const shape of PIECES) {
      const area = areaOf(cornersOf(shape, { turn: 0, isFlipped: false, at: ORIGIN }));

      for (let turn = 0; turn < TURNS; turn++)
        for (const isFlipped of [false, true])
          expect(areaOf(cornersOf(shape, { turn, isFlipped, at: ORIGIN }))).toBeCloseTo(area);

      expect(exactCorners(shape, { turn: TURNS, isFlipped: false, at: ORIGIN })).toEqual(
        exactCorners(shape, { turn: 0, isFlipped: false, at: ORIGIN }),
      );
    }
  });

  it("share the area they overlap in, but not an edge", () => {
    const square = (x: number) =>
      cornersOf("square", { turn: 0, isFlipped: false, at: [x, 0, 0, 0] });

    expect(sharedArea(square(0), square(1))).toBeCloseTo(2);
    expect(isOverlapping(square(0), square(2))).toBe(false);
  });
});

describe("figures", () => {
  it("has eight for every level", () => {
    for (const level of LEVEL_IDS)
      expect(Object.values(FIGURES).filter((one) => one.level === level)).toHaveLength(8);
  });

  it.each(Object.keys(FIGURES))("%s uses every piece once and can be laid by tapping", (figure) => {
    const ground = groundOf(figure);

    expect(ground).toHaveLength(PIECES.length);
    expect(ground.reduce((sum, corners) => sum + areaOf(corners), 0)).toBeCloseTo(WHOLE_AREA);

    for (const a of PIECE_NUMBERS)
      for (const b of PIECE_NUMBERS.slice(a + 1))
        expect(isOverlapping(ground[a] ?? [], ground[b] ?? [])).toBe(false);

    const solution = solutionOf(figure);
    let state: TangramState = start({ figure });

    // Tap the middle of every piece, again for those that need a neighbour first.
    for (const piece of PIECE_NUMBERS.flatMap(() => PIECE_NUMBERS)) {
      const pose = solution[piece] as Pose;

      if (fittingPieces(state).includes(piece)) continue;

      const found = settle(state, piece, pose, middleOf(ground[piece] ?? []));

      if (isSamePose(found, pose)) state = apply(state, place(piece, found)) as TangramState;
    }

    expect(outcome(state)).toBe("won");
  });

  it("are picked from the chosen level", () => {
    for (let seed = 1; seed <= 20; seed++) {
      expect(FIGURES[create("hard", seededRandom(seed)).figure]?.level).toBe("hard");
      expect(FIGURES).toHaveProperty([create("all", seededRandom(seed)).figure]);
    }
  });
});

describe("a round", () => {
  const begin = start({ figure: "rectangle" });
  const solution = solutionOf("rectangle");
  const first = apply(begin, place(0, solution[0] as Pose)) as TangramState;

  it("starts with all pieces beside the figure", () => {
    for (const figure of Object.keys(FIGURES)) {
      const pieces = piecesOf(start({ figure }));

      for (const piece of pieces)
        for (const other of [...groundOf(figure), ...pieces.filter((one) => one !== piece)])
          expect(isOverlapping(piece, other)).toBe(false);
    }
  });

  it("lets pieces lie anywhere, but they only fit without overlaps", () => {
    const both = apply(first, place(1, solution[0] as Pose)) as TangramState;

    expect(fittingPieces(first)).toEqual([0]);
    expect(fittingPieces(both)).toEqual([]);
    expect(apply(first, place(0, solution[0] as Pose))).toBeNull();
  });

  it("finds the piece on top", () => {
    const both = apply(first, place(1, solution[0] as Pose)) as TangramState;
    const middle = middleOf(cornersOf(shapeOf(0), solution[0] as Pose));

    expect(pieceAt(begin, middle)).toBeNull();
    expect(pieceAt(first, middle)).toBe(0);
    expect(pieceAt(both, middle)).toBe(1);
    expect(pieceAt(both, middle, [1, 0])).toBe(0);
  });

  it("leaves a piece close to where it was put when it fits nowhere near", () => {
    const pose = settle(begin, 0, { turn: 3, isFlipped: false }, [-7.3, 9.6]);
    const [x, y] = middleOf(cornersOf("large", pose));

    expect(Math.abs(x + 7.3)).toBeLessThan(0.15);
    expect(Math.abs(y - 9.6)).toBeLessThan(0.15);
    expect(pose.turn).toBe(3);
  });

  it("is won with another way to compose the figure", () => {
    // The mirror image of the rectangle: a solution that is not stored.
    const width = 8;
    const state = PIECE_NUMBERS.reduce<TangramState>((now, piece) => {
      const shape = shapeOf(piece);
      const mirrored = cornersOf(shape, solution[piece] as Pose).map(
        ([x, y]) => [width - x, y] as const,
      );
      const poses = [false, true].flatMap((isFlipped) =>
        Array.from({ length: TURNS }, (_, turn) =>
          exactCorners(shape, solution[piece] as Pose).map(([a, b, c, d]) => ({
            turn,
            isFlipped,
            at: [width - a, 0 - b, c, d] as const,
          })),
        ).flat(),
      );
      const pose = poses.find(
        (one) =>
          sharedArea(cornersOf(shape, one), mirrored.toReversed()) >
          areaOf(mirrored.toReversed()) - 1e-6,
      );

      return apply(now, place(piece, pose as Pose)) as TangramState;
    }, begin);

    expect(outcome(state)).toBe("won");
    expect(state.poses).not.toEqual(solution);
  });
});

describe("hints", () => {
  it("solve every figure one piece at a time", () => {
    for (const figure of Object.keys(FIGURES)) {
      let state = start({ figure });

      for (const _ of PIECE_NUMBERS) state = apply(state, { type: "hint" }) as TangramState;

      expect(state).toMatchObject({ hints: 7, moves: 0 });
      expect(outcome(state)).toBe("won");
    }
  });

  it("put what lies in the way back beside the figure", () => {
    const begin = start({ figure: "square" });
    const middle = middleOf(groundOf("square")[0] ?? []);
    const pose = settle(begin, 5, { turn: 0, isFlipped: false }, middle);
    const state = apply(begin, place(5, pose)) as TangramState;
    const hinted = apply(state, { type: "hint" }) as TangramState;

    expect(hinted.poses[0]).toEqual(solutionOf("square")[0]);
    expect(hinted.poses[5]).toEqual(begin.poses[5]);
  });
});

describe("the view", () => {
  it("finds the point of a tap on a picture with space at its sides", () => {
    const view = viewOf([
      [0, 0],
      [4, 4],
    ]);

    expect(view).toEqual({ x: -0.4, y: -0.4, width: 4.8, height: 4.8 });
    expect(tapToPoint(view, { left: 10, top: 20, width: 200, height: 96 }, [110, 68])).toEqual([
      expect.closeTo(2),
      expect.closeTo(2),
    ]);
    expect(tapToPoint(view, { left: 10, top: 20, width: 200, height: 96 }, [130, 48])).toEqual([
      expect.closeTo(3),
      expect.closeTo(1),
    ]);
  });

  it("keeps pieces within reach", () => {
    expect(keepInView({ x: 0, y: 0, width: 10, height: 5 }, [-4, 9])).toEqual([1, 4]);
  });
});
