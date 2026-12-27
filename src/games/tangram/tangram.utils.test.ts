import { seededRandom } from "@/test/random.utils";
import {
  apply,
  create,
  groundOf,
  LEVEL_IDS,
  outcome,
  pieceAt,
  shapeOf,
  snap,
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
import { tapToPoint, viewOf } from "./tangram-view.utils";

/** Area of all seven pieces together. */
const WHOLE_AREA = 32;

const ORIGIN = [0, 0, 0, 0] as const;

const lay = (piece: number, pose: Pose) => ({ type: "lay", piece, ...pose }) as const;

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

      if (state.laid[piece]) continue;

      const found = snap(state, piece, pose, middleOf(ground[piece] ?? []));

      if (found?.at.join() === pose.at.join())
        state = apply(state, lay(piece, found)) as TangramState;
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
  const first = apply(begin, lay(0, solution[0] as Pose)) as TangramState;

  it("refuses pieces that overlap, stick out or are used", () => {
    expect(apply(first, lay(1, solution[0] as Pose))).toBeNull();
    expect(apply(first, lay(0, solution[1] as Pose))).toBeNull();
    expect(apply(begin, lay(5, { turn: 0, isFlipped: false, at: [-1, 0, 0, 0] }))).toBeNull();
    expect(apply(begin, { type: "lift", piece: 0 })).toBeNull();
  });

  it("finds a laid piece and takes it back", () => {
    const middle = middleOf(cornersOf(shapeOf(0), solution[0] as Pose));

    expect(pieceAt(begin, middle)).toBeNull();
    expect(pieceAt(first, middle)).toBe(0);
    expect(apply(first, { type: "lift", piece: 0 })?.laid).toEqual(begin.laid);
  });

  it("finds no place far away from a tap", () => {
    expect(snap(begin, 0, { turn: 0, isFlipped: false }, [50, 50])).toBeNull();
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

      return apply(now, lay(piece, pose as Pose)) as TangramState;
    }, begin);

    expect(outcome(state)).toBe("won");
    expect(state.laid).not.toEqual(solution);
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

  it("take away what lies in the way", () => {
    const begin = start({ figure: "square" });
    const [target] = groundOf("square");
    const inTheWay = snap(begin, 5, { turn: 1, isFlipped: false }, middleOf(target ?? []));
    const other = snap(begin, 5, { turn: 0, isFlipped: false }, middleOf(target ?? []));
    const pose = inTheWay ?? other;

    expect(pose).not.toBeNull();

    const state = apply(begin, lay(5, pose as Pose)) as TangramState;
    const hinted = apply(state, { type: "hint" }) as TangramState;

    expect(hinted.laid[0]).not.toBeNull();
    expect(hinted.laid[5] === null).toBe(
      isOverlapping(cornersOf("square", pose as Pose), target ?? []),
    );
  });
});

describe("the view", () => {
  it("finds the point of a tap on a picture with space at its sides", () => {
    const view = viewOf([
      [0, 0],
      [4, 4],
    ]);

    expect(view).toEqual({ x: -0.5, y: -0.5, width: 5, height: 5 });
    expect(tapToPoint(view, { left: 10, top: 20, width: 200, height: 100 }, [110, 70])).toEqual([
      2, 2,
    ]);
    expect(tapToPoint(view, { left: 10, top: 20, width: 200, height: 100 }, [130, 50])).toEqual([
      3, 1,
    ]);
  });
});
