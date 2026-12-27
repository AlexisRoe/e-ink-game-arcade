import { cellCount, ORTHOGONAL, range, stepFrom } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";
import {
  type Beam,
  type BeamlinePuzzle,
  beamKey,
  type Detector,
  KINDS,
  type LevelId,
  meet,
  type Part,
  PIECES,
  type Piece,
  type Placed,
  partOf,
  SIZES,
  type Source,
  takenCells,
  trace,
} from "./beamline.utils";

/** What a level is made of. */
interface LevelSetup {
  /** Number of sources. */
  readonly sources: number;
  /** Number of walls. */
  readonly walls: number;
  /** Parts that stand on the grid from the start. */
  readonly fixed: readonly Part[];
  /** Parts the player gets. */
  readonly stock: readonly Part[];
  /** Number of detectors. */
  readonly detectors: number;
  /** Fewest cells the light must cross; short ways are found at a glance. */
  readonly leastLight: number;
  /** Grids with more solutions are thrown away. */
  readonly mostSolutions: number;
}

/** All levels. */
export const LEVELS: Readonly<Record<LevelId, LevelSetup>> = {
  easy: {
    sources: 1,
    walls: 6,
    fixed: ["mirror"],
    stock: ["mirror", "mirror", "mirror"],
    detectors: 1,
    leastLight: 13,
    mostSolutions: 6,
  },
  normal: {
    sources: 1,
    walls: 8,
    fixed: ["mirror", "mirror"],
    stock: ["mirror", "mirror", "mirror", "splitter"],
    detectors: 2,
    leastLight: 14,
    mostSolutions: 4,
  },
  hard: {
    sources: 1,
    walls: 8,
    fixed: ["mirror", "mirror"],
    stock: ["mirror", "mirror", "mirror", "prism"],
    detectors: 3,
    leastLight: 22,
    mostSolutions: 3,
  },
  expert: {
    sources: 2,
    walls: 12,
    fixed: ["mirror", "splitter"],
    stock: ["mirror", "mirror", "mirror", "prism"],
    detectors: 4,
    leastLight: 20,
    mostSolutions: 3,
  },
};

/** Positions the solver looks at before it gives up; a count, so every tablet decides alike. */
const MOST_POSITIONS = 60_000;

/** What the solver found out. */
export interface Solved {
  /** Different ways to win with the whole stock, as far as they were counted. */
  readonly solutions: number;
  /** It can be won with a part left over. */
  readonly hasShortcut: boolean;
  /** Every way was looked at. */
  readonly isComplete: boolean;
}

/** Beams still to follow, as a list that branches can share. */
interface Pending {
  readonly beam: Beam;
  readonly rest: Pending | null;
}

/** Puts beams in front of a list. */
const pend = (beams: readonly Beam[], rest: Pending | null): Pending | null =>
  beams.reduce<Pending | null>((list, beam) => ({ beam, rest: list }), rest);

/**
 * Finds all ways to win. It follows the light and decides only the cells that light reaches:
 * a part in the dark is never needed. Stops at a shortcut or at one solution too many.
 */
export function solve(
  puzzle: BeamlinePuzzle,
  mostSolutions: number,
  mostPositions = MOST_POSITIONS,
): Solved {
  const size = SIZES[puzzle.level];
  const blocked = new Set([...puzzle.walls, ...puzzle.sources.map(({ cell }) => cell)]);
  const wanted = new Map(puzzle.detectors.map(({ cell, kind }) => [cell, kind]));
  const decided = new Map<number, Piece | null>(
    puzzle.fixed.map(({ cell, piece }) => [cell, piece]),
  );
  const left = { mirror: 0, splitter: 0, prism: 0 };
  const seen = new Uint8Array(cellCount(size) * ORTHOGONAL.length * KINDS.length);
  const reached = new Set<number>();
  let positions = 0;
  let solutions = 0;
  let hasShortcut = false;

  for (const { piece } of puzzle.solution) left[partOf(piece)] += 1;

  const isDone = () => hasShortcut || solutions > mostSolutions || positions > mostPositions;

  /** Follows all pending light, and tries every choice at the first open cell. */
  const follow = (start: Pending | null): void => {
    const newKeys: number[] = [];
    const newReached: number[] = [];
    let pending = start;
    let open: Beam | null = null;
    positions += 1;

    while (pending && !open) {
      const { beam } = pending;
      const key = beamKey(beam);
      const cell = stepFrom(size, beam.cell, ORTHOGONAL[beam.dir] ?? [0, 0]);
      pending = pending.rest;

      if (seen[key]) continue;

      seen[key] = 1;
      newKeys.push(key);

      if (cell === null || blocked.has(cell)) continue;

      const kind = wanted.get(cell);

      if (kind) {
        if (kind === beam.kind && !reached.has(cell)) {
          reached.add(cell);
          newReached.push(cell);
        }

        continue;
      }

      const next = { ...beam, cell };
      const piece = decided.get(cell);

      if (piece === undefined && left.mirror + left.splitter + left.prism > 0) open = next;
      else pending = pend(piece ? meet(piece, next) : [next], pending);
    }

    if (open) {
      for (const piece of [null, ...PIECES]) {
        if (piece && left[partOf(piece)] === 0) continue;

        if (piece) left[partOf(piece)] -= 1;

        decided.set(open.cell, piece);
        follow(pend(piece ? meet(piece, open) : [open], pending));

        if (piece) left[partOf(piece)] += 1;

        if (isDone()) break;
      }

      decided.delete(open.cell);
    } else if (reached.size === wanted.size) {
      if (left.mirror + left.splitter + left.prism > 0) hasShortcut = true;
      else solutions += 1;
    }

    for (const key of newKeys) seen[key] = 0;

    for (const cell of newReached) reached.delete(cell);
  };

  follow(
    pend(
      puzzle.sources.map(({ cell, dir }) => ({ cell, dir, kind: "white" })),
      null,
    ),
  );

  return { solutions, hasShortcut, isComplete: !isDone() };
}

/** One of the positions a part can stand in. */
function anyPiece(part: Part, randomInt: RandomInt): Piece {
  const pieces = PIECES.filter((piece) => partOf(piece) === part);

  return pieces[randomInt(pieces.length)] as Piece;
}

/** Sources at the edge that shine onto the grid, each from another side. */
function layLamps(level: LevelId, randomInt: RandomInt): Source[] {
  const { cols, rows } = SIZES[level];
  const inner = (length: number) => 1 + randomInt(length - 2);
  const sides = [
    (): Source => ({ cell: (rows - 1) * cols + inner(cols), dir: 0 }),
    (): Source => ({ cell: inner(rows) * cols, dir: 1 }),
    (): Source => ({ cell: inner(cols), dir: 2 }),
    (): Source => ({ cell: inner(rows) * cols + cols - 1, dir: 3 }),
  ];

  return shuffle(sides, randomInt)
    .slice(0, LEVELS[level].sources)
    .map((lamp) => lamp());
}

/** The cells light goes through after its last part, for every beam that ends unused. */
function lastRuns(grid: Omit<BeamlinePuzzle, "solution">, placed: readonly Placed[]): Beam[][] {
  const size = SIZES[grid.level];
  const { beams } = trace(grid, placed);
  const taken = new Set([...takenCells(grid), ...placed.map(({ cell }) => cell)]);
  const after = (beam: Beam) => stepFrom(size, beam.cell, ORTHOGONAL[beam.dir] ?? [0, 0]);

  return beams
    .filter((beam) => taken.has(beam.cell))
    .flatMap((first) => {
      const run: Beam[] = [];
      let cell = after(first);

      while (cell !== null && !taken.has(cell)) {
        run.push({ ...first, cell });
        cell = after({ ...first, cell });
      }

      const isUsed = cell !== null && placed.concat(grid.fixed).some((one) => one.cell === cell);

      return run.length === 0 || isUsed ? [] : [run];
    });
}

/** Lays one random grid from its solution, or null when it did not work out. */
function draft(level: LevelId, randomInt: RandomInt): BeamlinePuzzle | null {
  const setup = LEVELS[level];
  const sources = layLamps(level, randomInt);
  const free = shuffle(
    range(cellCount(SIZES[level])).filter((cell) => sources.every((one) => one.cell !== cell)),
    randomInt,
  );
  const walls = free.slice(0, setup.walls);
  const fixed = setup.fixed.map((part, index) => ({
    cell: free[setup.walls + index] as number,
    piece: anyPiece(part, randomInt),
  }));
  const grid = { level, sources, walls, fixed, detectors: [] as Detector[] };
  const taken = new Set(takenCells(grid));
  const solution: Placed[] = [];

  for (const part of shuffle(setup.stock, randomInt)) {
    const passed = [...new Set(trace(grid, solution).beams.map(({ cell }) => cell))].filter(
      (cell) => !taken.has(cell),
    );

    if (passed.length === 0) return null;

    const cell = passed[randomInt(passed.length)] as number;
    taken.add(cell);
    solution.push({ cell, piece: anyPiece(part, randomInt) });
  }

  const runs = shuffle(lastRuns(grid, solution), randomInt).slice(0, setup.detectors);
  const detectors = runs.map((run) => {
    // In the farther half of the way, so that the light has to be followed.
    const { cell, kind } = run[run.length - 1 - randomInt(Math.ceil(run.length / 2))] as Beam;

    return { cell, kind };
  });
  const puzzle = { ...grid, detectors, solution };
  const cells = new Set(detectors.map(({ cell }) => cell));

  const { beams, reached } = trace(puzzle, solution);

  return cells.size === setup.detectors &&
    reached.length === setup.detectors &&
    beams.length >= setup.leastLight
    ? puzzle
    : null;
}

/** Lays grids until one needs the whole stock and has few solutions. */
export function create(level: LevelId, randomInt: RandomInt): BeamlinePuzzle {
  const { mostSolutions } = LEVELS[level];

  while (true) {
    const puzzle = draft(level, randomInt);

    if (puzzle && solve(puzzle, mostSolutions).isComplete) return puzzle;
  }
}
