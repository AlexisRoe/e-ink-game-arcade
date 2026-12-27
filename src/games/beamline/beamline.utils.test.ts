import { playAll } from "@/test/games.utils";
import { seededRandom } from "@/test/random.utils";
import beamline from "./beamline.game";
import {
  apply,
  type BeamlineAction,
  type BeamlinePuzzle,
  type BeamlineState,
  isPuzzle,
  LEVEL_IDS,
  lightOf,
  meet,
  outcome,
  start,
  trace,
} from "./beamline.utils";
import { create, LEVELS, solve } from "./beamline-create.utils";
import { lightLines } from "./beamline-lines.utils";

/** Up, right, down and left. */
const [UP, RIGHT, DOWN, LEFT] = [0, 1, 2, 3];

/** One mirror in the first row sends the light down to the detector. */
const PUZZLE: BeamlinePuzzle = {
  level: "easy",
  sources: [{ cell: 0, dir: 1 }],
  walls: [6],
  fixed: [],
  detectors: [{ cell: 19, kind: "white" }],
  solution: [{ cell: 3, piece: "mirror-down" }],
};

const tap = (cell: number, part: "mirror" | "splitter" | "prism" = "mirror"): BeamlineAction => ({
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
    expect(isPuzzle({ ...PUZZLE, sources: [{ cell: 0, dir: 4 }] })).toBe(false);
  });
});

describe("the solver", () => {
  it("counts solutions and finds shortcuts", () => {
    expect(solve(PUZZLE, 9)).toEqual({ solutions: 1, hasShortcut: false, isComplete: true });

    const spare = { ...PUZZLE, solution: [...PUZZLE.solution, { cell: 40, piece: "prism" }] };

    expect(solve(spare as BeamlinePuzzle, 9).hasShortcut).toBe(true);
    expect(solve(PUZZLE, 9, 2).isComplete).toBe(false);
  });
});

describe.each(LEVEL_IDS)("random grids: %s", (level) => {
  // One test per grid: the time to make one varies.
  it.each(Array.from({ length: 15 }, (_, seed) => seed + 1))(
    "need the whole stock and have few solutions (%i)",
    (seed) => {
      const puzzle = create(level, seededRandom(seed));
      const { solutions, hasShortcut } = solve(puzzle, LEVELS[level].mostSolutions);

      expect(isPuzzle(puzzle)).toBe(true);
      expect(puzzle.solution).toHaveLength(LEVELS[level].stock.length);
      expect(hasShortcut).toBe(false);
      expect(solutions).toBeGreaterThan(0);

      // Taking any single part away leaves a detector dark.
      for (const part of puzzle.solution) {
        const fewer = puzzle.solution.filter((one) => one !== part);

        expect(trace(puzzle, fewer).reached.length).toBeLessThan(puzzle.detectors.length);
      }
    },
  );

  it("can be played to the end", () => {
    const puzzle = create(level, seededRandom(99));
    const taps = puzzle.solution.flatMap(({ cell, piece }) => {
      const action = tap(cell, piece.split("-")[0] as "mirror");

      return piece.endsWith("down") ? [action, action] : [action];
    });
    const { state } = playAll(beamline, puzzle, [...taps, { type: "light" }]);

    expect(beamline.outcome(state)).toBe("won");
    expect(lightOf(state as BeamlineState).reached).toHaveLength(puzzle.detectors.length);
  });
});
