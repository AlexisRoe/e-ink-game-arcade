import { playAll } from "@/test/games.utils";
import { seededRandom } from "@/test/random.utils";
import beamline from "./beamline.game";
import {
  apply,
  type BeamlineAction,
  type BeamlinePuzzle,
  type BeamlineState,
  isPuzzle,
  isRight,
  lightOf,
  meet,
  outcome,
  type Part,
  partOf,
  start,
  throughPortal,
  trace,
} from "./beamline.utils";
import { create, setupOf, solve } from "./beamline-create.utils";
import { lightLines } from "./beamline-lines.utils";

/** Up, right, down and left. */
const [UP, RIGHT, DOWN, LEFT] = [0, 1, 2, 3];

/** One mirror in the first row sends the light down to the detector. */
const PUZZLE: BeamlinePuzzle = {
  mode: "medium",
  stage: 0,
  size: "small",
  sources: [{ cell: 0, dir: 1 }],
  walls: [6],
  darks: [],
  portals: [],
  fixed: [],
  detectors: [{ cell: 19, kind: "white" }],
  solution: [{ cell: 3, piece: "mirror-down" }],
};

const tap = (cell: number, part: Part = "mirror"): BeamlineAction => ({
  type: "tap",
  cell,
  part,
});

/** State after several legal actions. */
const stateAfter = (...actions: BeamlineAction[]): BeamlineState =>
  actions.reduce<BeamlineState>((state, action) => {
    const next = apply(state, action);

    if (!next) throw new Error(`illegal: ${JSON.stringify(action)}`);

    return next;
  }, start(PUZZLE));

describe("parts", () => {
  const dirs = (piece: Parameters<typeof meet>[0], dir: number, kind = "white" as const) =>
    meet(piece, { cell: 0, dir, kind }).map((beam) => beam.dir);

  it("mirrors turn light from every side", () => {
    expect([UP, RIGHT, DOWN, LEFT].flatMap((dir) => dirs("mirror-up", dir as number))).toEqual([
      RIGHT,
      UP,
      LEFT,
      DOWN,
    ]);
    expect([UP, RIGHT, DOWN, LEFT].flatMap((dir) => dirs("mirror-down", dir as number))).toEqual([
      LEFT,
      DOWN,
      RIGHT,
      UP,
    ]);
  });

  it("splitters also let light through", () => {
    expect(dirs("splitter-up", 1)).toEqual([RIGHT, UP]);
    expect(dirs("splitter-down", 1)).toEqual([RIGHT, DOWN]);
  });

  it("prisms split white light, and bend split light by its kind", () => {
    expect(meet("prism", { cell: 0, dir: 0, kind: "white" })).toEqual([
      { cell: 0, dir: UP, kind: "solid" },
      { cell: 0, dir: LEFT, kind: "dashed" },
      { cell: 0, dir: RIGHT, kind: "dotted" },
    ]);
    expect(meet("prism", { cell: 0, dir: 3, kind: "dotted" })).toEqual([
      { cell: 0, dir: UP, kind: "dotted" },
    ]);
  });
});

describe("light", () => {
  it("ends when it runs in a circle", () => {
    const { beams } = trace({ ...PUZZLE, walls: [] }, [
      { cell: 3, piece: "splitter-down" },
      { cell: 19, piece: "mirror-up" },
      { cell: 17, piece: "mirror-down" },
      { cell: 1, piece: "splitter-up" },
    ]);

    expect(beams.length).toBeLessThan(48 * 4);
  });

  it("only counts for a detector of its kind", () => {
    const solid = { ...PUZZLE, detectors: [{ cell: 19, kind: "solid" as const }] };

    expect(trace(PUZZLE, PUZZLE.solution).reached).toEqual([19]);
    expect(trace(solid, PUZZLE.solution).reached).toEqual([]);
  });

  it("is drawn side by side where kinds share a way", () => {
    const lines = lightLines(
      { cols: 3, rows: 1 },
      [
        { cell: 0, dir: 1, kind: "solid" },
        { cell: 1, dir: 3, kind: "dashed" },
        { cell: 1, dir: 1, kind: "solid" },
      ],
      new Set([2]),
      40,
    );

    expect(lines).toEqual([
      { kind: "solid", d: "M20,27l40,0M60,20l20,0" },
      { kind: "dashed", d: "M60,13l-40,0" },
    ]);
  });
});

describe("a round", () => {
  it("turns a mirror and takes it back", () => {
    expect(stateAfter(tap(3)).placed[3]).toBe("mirror-up");
    expect(stateAfter(tap(3), tap(3)).placed[3]).toBe("mirror-down");
    expect(stateAfter(tap(3), tap(3), tap(3)).placed[3]).toBeNull();
  });

  it("refuses taken cells, missing parts and changes in the light", () => {
    const state = stateAfter(tap(3));

    for (const cell of [0, 6, 19, 48]) expect(apply(start(PUZZLE), tap(cell))).toBeNull();

    expect(apply(state, tap(4))).toBeNull();
    expect(apply(state, tap(4, "prism"))).toBeNull();
    expect(apply(state, { type: "plan" })).toBeNull();
    expect(apply(stateAfter(tap(3), { type: "light" }), tap(3))).toBeNull();
  });

  it("goes back to planning after a miss, and no undo takes the try back", () => {
    const missed = stateAfter(tap(3), { type: "light" });

    expect(outcome(missed)).toBeNull();
    expect(beamline.canUndo?.(missed)).toBe(false);

    const plan = stateAfter(tap(3), { type: "light" }, { type: "plan" });

    expect(plan).toMatchObject({ isLit: false, tries: 1, placed: missed.placed });
    expect(beamline.canUndo?.(plan)).toBe(false);
    expect(beamline.canUndo?.(apply(plan, tap(3)))).toBe(true);
  });

  it("is won in the light only", () => {
    expect(outcome(stateAfter(tap(3), tap(3)))).toBeNull();

    const won = stateAfter(tap(3), tap(3), { type: "light" });

    expect(outcome(won)).toBe("won");
    expect(apply(won, { type: "plan" })).toBeNull();
  });
});

describe("stored grids", () => {
  it("must be solved by their solution", () => {
    expect(isPuzzle(PUZZLE)).toBe(true);
    expect(isPuzzle({ ...PUZZLE, solution: [{ cell: 4, piece: "mirror-down" }] })).toBe(false);
    expect(isPuzzle({ ...PUZZLE, walls: [3] })).toBe(false);
    expect(isPuzzle({ ...PUZZLE, detectors: [] })).toBe(false);
    expect(isPuzzle({ ...PUZZLE, portals: [40] })).toBe(false);
    expect(isPuzzle({ ...PUZZLE, darks: [11] })).toBe(false);
    expect(isPuzzle({ ...PUZZLE, sources: [{ cell: 0, dir: 4 }] })).toBe(false);
  });
});

describe("dark sensors, portals and filters", () => {
  const light = (change: Partial<BeamlinePuzzle>, solution = PUZZLE.solution) =>
    trace({ ...PUZZLE, ...change }, solution);

  it("a touched dark sensor stops light and spoils the round", () => {
    expect(light({ darks: [11] })).toMatchObject({ reached: [], touched: [11] });

    const splitter = [{ cell: 3, piece: "splitter-down" as const }];

    expect(isRight(PUZZLE, light({}, splitter))).toBe(true);
    expect(isRight(PUZZLE, light({ darks: [5] }, splitter))).toBe(false);
  });

  it("portals pass light on in the same direction, from both sides", () => {
    // Down at column 4 instead of 3: in at cell 1, out at cell 9 one row below.
    const { beams } = light({ portals: [1, 9], detectors: [] }, []);

    expect(beams).toContainEqual({ cell: 9, dir: RIGHT, kind: "white" });
    expect(beams).toContainEqual({ cell: 15, dir: RIGHT, kind: "white" });
    expect(beams.some(({ cell }) => cell === 2)).toBe(false);
    expect(throughPortal([1, 9], 9)).toBe(1);
    expect(throughPortal([], 9)).toBe(9);
  });

  it("filters take their kind out of white light and stop the others", () => {
    const beam = { cell: 0, dir: 1 };

    expect(meet("filter-dashed", { ...beam, kind: "white" })).toEqual([
      { ...beam, kind: "dashed" },
    ]);
    expect(meet("filter-dashed", { ...beam, kind: "dashed" })).toHaveLength(1);
    expect(meet("filter-dashed", { ...beam, kind: "solid" })).toEqual([]);
  });
});

describe("help", () => {
  it("a hint repairs a wrong part and cannot be undone", () => {
    const hinted = stateAfter(tap(10), { type: "hint" });

    expect(hinted).toMatchObject({ hints: 1, changes: 0 });
    expect(hinted.placed[10]).toBeNull();
    expect(hinted.placed[3]).toBe("mirror-down");
    expect(apply(hinted, { type: "hint" })).toBeNull();
    expect(beamline.canUndo?.(hinted)).toBe(false);
  });

  it("a hint replaces a wrong part on the right cell", () => {
    expect(stateAfter(tap(3), { type: "hint" }).placed[3]).toBe("mirror-down");
  });

  it("the solution ends the round without reaching a stage", () => {
    const solved = stateAfter({ type: "solve" });

    expect(outcome(solved)).toBe("lost");
    expect(isRight(solved, lightOf(solved))).toBe(true);
    expect(beamline.headline?.(solved)).toBe("This is the solution");
    expect(apply(solved, { type: "plan" })).toBeNull();
  });
});

describe("the solver", () => {
  it("finds another way, also with a part left over", () => {
    expect(solve(PUZZLE)).toEqual({ other: null, isComplete: true });

    const spare = { ...PUZZLE, solution: [...PUZZLE.solution, { cell: 40, piece: "prism" }] };

    expect(solve(spare as BeamlinePuzzle).other).toEqual(PUZZLE.solution);
    expect(solve(PUZZLE, 1).isComplete).toBe(false);
  });

  it("does not count another place of a filter on the same stretch", () => {
    const filtered: BeamlinePuzzle = {
      ...PUZZLE,
      detectors: [{ cell: 5, kind: "solid" }],
      solution: [{ cell: 2, piece: "filter-solid" }],
    };

    expect(solve(filtered)).toEqual({ other: null, isComplete: true });
  });
});

/** Modes and stages to try: every first stage, every later difficulty and all single rounds. */
const ROUNDS = [
  ...Array.from({ length: 11 }, (_, index) => ["journey", index + 1] as const),
  ["journey", 16],
  ["journey", 500],
  ["medium", 1],
  ["hard", 1],
  ["expert", 1],
] as const;

describe.each(ROUNDS)("random grids: %s %i", (mode, stage) => {
  it.each([1, 2, 3, 4])("can be won by tapping, and only with every part (%i)", (seed) => {
    const puzzle = create(mode, stage, seededRandom(seed));

    expect(isPuzzle(JSON.parse(JSON.stringify(puzzle)))).toBe(true);
    expect(puzzle.stage).toBe(mode === "journey" ? stage : 0);

    for (const part of puzzle.solution) {
      const fewer = puzzle.solution.filter((one) => one !== part);

      expect(isRight(puzzle, trace(puzzle, fewer))).toBe(false);
    }

    const taps = puzzle.solution.flatMap(({ cell, piece }) => {
      const action = tap(cell, partOf(piece));

      return piece.endsWith("down") ? [action, action] : [action];
    });
    const { state } = playAll(beamline, puzzle, [...taps, { type: "light" }]);

    expect(beamline.outcome(state)).toBe("won");
    expect(beamline.nextStage?.(state)).toBe(mode === "journey" ? stage + 1 : null);
  });
});

describe("the journey", () => {
  it("brings new parts one after the other, and all of them later", () => {
    const partsUpTo = (stage: number) =>
      new Set(
        Array.from({ length: stage }, (_, index) => index + 1).flatMap(
          (one) => setupOf("journey", one, seededRandom(1)).stock,
        ),
      );

    expect([...partsUpTo(4)]).toEqual(["mirror", "splitter"]);
    expect([...partsUpTo(6)]).toEqual(["mirror", "splitter", "prism"]);
    expect([...partsUpTo(10)]).toEqual(["mirror", "splitter", "prism", "filter"]);
    expect(setupOf("journey", 6, seededRandom(1)).hasPortals).toBe(false);
    expect(setupOf("journey", 7, seededRandom(1)).hasPortals).toBe(true);
    expect(setupOf("journey", 26, seededRandom(1)).sources).toBe(2);
  });
});
