import { cellCount, ORTHOGONAL, range, stepFrom } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";
import {
  type Beam,
  type BeamlinePuzzle,
  beamKey,
  type Detector,
  FILTER_KINDS,
  isRight,
  KINDS,
  type Mode,
  meet,
  noParts,
  PIECES,
  type Piece,
  type Placed,
  partOf,
  SIZES,
  type Source,
  takenCells,
  throughPortal,
  trace,
} from "./beamline.utils";
import { partsNeeded } from "./beamline-distance.utils";
import {
  FIRST_STAGES,
  type Setup,
  type StockPart,
  TIER_STARTS,
  TIERS,
} from "./beamline-stages.constants";

/** Positions the solver looks at before it gives up; a count, so every tablet decides alike. */
const MOST_POSITIONS = 20_000;

/** Walls that may be added to close easier ways when no more dark sensors are allowed. */
const MOST_NEW_WALLS = 5;

/** A filter does the same anywhere on its stretch of light, so its place makes no other way. */
const isFilter = (piece: Piece): boolean => piece in FILTER_KINDS;

/** Different beams that can leave a cell. */
const BEAMS_PER_CELL = ORTHOGONAL.length * KINDS.length;

/** What the solver found out. */
export interface Solved {
  /** A way to win that is not the stored one; it may leave parts over. */
  readonly other: readonly Placed[] | null;
  /** The search was not cut short, so without `other` the stored solution is most likely the only one. */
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
 * Looks for a second way to win. It follows the light and decides only the cells that light
 * reaches: a part in the dark is never needed. A touched dark sensor ends a branch at once.
 */
export function solve(puzzle: BeamlinePuzzle, mostPositions = MOST_POSITIONS): Solved {
  const size = SIZES[puzzle.size];
  const blocked = new Set([...puzzle.walls, ...puzzle.sources.map(({ cell }) => cell)]);
  const darks = new Set(puzzle.darks);
  const wanted = new Map(puzzle.detectors.map(({ cell, kind }) => [cell, kind]));
  const intended = new Map(puzzle.solution.map(({ cell, piece }) => [cell, piece]));
  const decided = new Map<number, Piece | null>([
    ...puzzle.fixed.map(({ cell, piece }) => [cell, piece] as const),
    ...puzzle.portals.map((cell) => [cell, null] as const),
  ]);
  const chosen: Placed[] = [];
  const left = noParts();
  const seen = new Uint8Array(cellCount(size) * BEAMS_PER_CELL);
  const reached = new Set<number>();
  const needed = partsNeeded(puzzle);
  let stock = puzzle.solution.length;
  let positions = 0;
  let other: readonly Placed[] | null = null;

  for (const { piece } of puzzle.solution) left[partOf(piece)] += 1;

  /**
   * True when the parts that are left are enough for every detector without light. It leaves
   * out that a placed part can also turn a second beam, so another way is missed now and then.
   */
  const canReachRest = (pending: Pending | null): boolean =>
    puzzle.detectors.every(({ cell }, index) => {
      if (reached.has(cell)) return true;

      for (let item = pending; item; item = item.rest) {
        if ((needed[index]?.[beamKey(item.beam)] ?? 0) <= stock) return true;
      }

      return false;
    });

  /** Tries every choice at an open cell. */
  const decide = (open: Beam, pending: Pending | null): void => {
    for (const piece of [null, ...PIECES]) {
      if (piece && left[partOf(piece)] === 0) continue;

      if (piece) {
        left[partOf(piece)] -= 1;
        stock -= 1;
        chosen.push({ cell: open.cell, piece });
      }

      decided.set(open.cell, piece);
      follow(pend(piece ? meet(piece, open) : [open], pending));

      if (piece) {
        left[partOf(piece)] += 1;
        stock += 1;
        chosen.pop();
      }

      if (other || positions > mostPositions) break;
    }

    decided.delete(open.cell);
  };

  /** Follows all pending light up to the first open cell. */
  const follow = (start: Pending | null): void => {
    if (!canReachRest(start)) return;

    const newKeys: number[] = [];
    const newReached: number[] = [];
    let pending = start;
    let open: Beam | null = null;
    let isTouched = false;
    positions += 1;

    while (pending && !open && !isTouched) {
      const { beam } = pending;
      const key = beamKey(beam);
      const cell = stepFrom(size, beam.cell, ORTHOGONAL[beam.dir] ?? [0, 0]);
      pending = pending.rest;

      if (seen[key]) continue;

      seen[key] = 1;
      newKeys.push(key);

      if (cell === null || blocked.has(cell)) continue;

      const kind = wanted.get(cell);

      if (darks.has(cell)) isTouched = true;
      else if (kind) {
        if (kind === beam.kind && !reached.has(cell)) {
          reached.add(cell);
          newReached.push(cell);
        }
      } else {
        const next = { ...beam, cell: throughPortal(puzzle.portals, cell) };
        const piece = decided.get(cell);

        if (piece === undefined && stock > 0) open = next;
        else pending = pend(piece ? meet(piece, next) : [next], pending);
      }
    }

    if (open) decide(open, pending);
    else if (!isTouched && reached.size === wanted.size) {
      const isIntended =
        chosen.length === intended.size &&
        chosen.every(({ cell, piece }) => isFilter(piece) || intended.get(cell) === piece);

      if (!isIntended) other = [...chosen];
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

  return { other, isComplete: positions <= mostPositions };
}

/** Any item of a list. */
const pick = <T>(items: readonly T[], randomInt: RandomInt): T =>
  items[randomInt(items.length)] as T;

/** One of the positions a part can stand in. */
const anyPiece = (part: StockPart, randomInt: RandomInt): Piece =>
  pick(
    PIECES.filter((piece) => piece.startsWith(part)),
    randomInt,
  );

/** Sources at the edge that shine onto the grid, each from another side. */
function layLamps({ size, sources }: Setup, randomInt: RandomInt): Source[] {
  const { cols, rows } = SIZES[size];
  const inner = (length: number) => 1 + randomInt(length - 2);
  const sides = [
    (): Source => ({ cell: (rows - 1) * cols + inner(cols), dir: 0 }),
    (): Source => ({ cell: inner(rows) * cols, dir: 1 }),
    (): Source => ({ cell: inner(cols), dir: 2 }),
    (): Source => ({ cell: inner(rows) * cols + cols - 1, dir: 3 }),
  ];

  return shuffle(sides, randomInt)
    .slice(0, sources)
    .map((lamp) => lamp());
}

/** A grid without its solution. */
type Grid = Omit<BeamlinePuzzle, "solution">;

/** The cells light goes through after its last part, for every beam that ends unused. */
function lastRuns(grid: Grid, placed: readonly Placed[]): Beam[][] {
  const size = SIZES[grid.size];
  const { beams } = trace(grid, placed);
  const ends = new Set([...grid.walls, ...grid.sources.map(({ cell }) => cell)]);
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

      return run.length > 0 && (cell === null || ends.has(cell)) ? [run] : [];
    });
}

/** Cells that light passes or leaves. */
const litCells = (grid: Grid, placed: readonly Placed[]): Set<number> =>
  new Set(trace(grid, placed).beams.map(({ cell }) => cell));

/** Tries per part to find a place where the parts before it keep their light. */
const TRIES_PER_PART = 8;

/** Lays the whole stock onto cells that light passes, or null when that does not work out. */
function layStock(grid: Grid, setup: Setup, randomInt: RandomInt): Placed[] | null {
  const taken = new Set(takenCells(grid));
  const first = litCells(grid, []);
  let solution: Placed[] = [];

  for (const part of shuffle(setup.stock, randomInt)) {
    const beams = trace(grid, solution).beams.filter(({ cell }) => !taken.has(cell));
    // Later parts stand off the first light, so that the way cannot be read off it.
    const isFirstFull = solution.filter(({ cell }) => first.has(cell)).length >= setup.sources;
    const places = beams.filter(
      ({ cell, kind }) =>
        !(isFirstFull && first.has(cell)) &&
        (kind === "white" || part === "mirror" || part === "splitter"),
    );
    let next: Placed[] | null = null;

    for (let tries = 0; places.length > 0 && !next && tries < TRIES_PER_PART; tries++) {
      const tried = [
        ...solution,
        { cell: pick(places, randomInt).cell, piece: anyPiece(part, randomInt) },
      ];
      const lit = litCells(grid, tried);

      if (tried.every(({ cell }) => lit.has(cell) || part.startsWith("filter"))) next = tried;
    }

    if (!next) return null;

    solution = next;
    taken.add((next.at(-1) as Placed).cell);
  }

  return solution;
}

/** Lays one random grid from its solution, or null when it did not work out. */
function draft(name: Pick<Grid, "mode" | "stage">, setup: Setup, randomInt: RandomInt) {
  const sources = layLamps(setup, randomInt);
  const free = shuffle(
    range(cellCount(SIZES[setup.size])).filter((cell) => sources.every((one) => one.cell !== cell)),
    randomInt,
  );
  const grid: Grid = {
    ...name,
    size: setup.size,
    sources,
    walls: free.splice(0, setup.walls),
    darks: [],
    portals: setup.hasPortals ? free.splice(0, 2) : [],
    fixed: free
      .splice(0, setup.fixed)
      .map((cell) => ({ cell, piece: anyPiece("mirror", randomInt) })),
    detectors: [],
  };
  const solution = layStock(grid, setup, randomInt);

  if (!solution) return null;

  // Split light first: only detectors for it make a prism or a filter necessary.
  const isWhite = ([beam]: Beam[]) => Number(beam?.kind === "white");
  const detectors: Detector[] = shuffle(lastRuns(grid, solution), randomInt)
    .toSorted((a, b) => isWhite(a) - isWhite(b))
    .slice(0, setup.detectors)
    .map((run) => {
      // In the farther half of the way, so that the light has to be followed.
      const { cell, kind } = run[run.length - 1 - randomInt(Math.ceil(run.length / 2))] as Beam;

      return { cell, kind };
    });
  const puzzle: BeamlinePuzzle = { ...grid, detectors, solution };

  return isWorthwhile(puzzle, setup) ? puzzle : null;
}

/** True when the solution works, uses everything and cannot be read off the first light. */
function isWorthwhile(puzzle: BeamlinePuzzle, setup: Setup): boolean {
  const { detectors, solution, portals, sources } = puzzle;

  if (new Set(detectors.map(({ cell }) => cell)).size !== setup.detectors) return false;

  const light = trace(puzzle, solution);
  const lit = new Set(light.beams.map(({ cell }) => cell));
  const first = litCells(puzzle, []);

  return (
    isRight(puzzle, light) &&
    light.beams.length >= setup.leastLight &&
    solution.every(({ cell }) => lit.has(cell)) &&
    (portals.length === 0 || portals.some((cell) => lit.has(cell))) &&
    solution.filter(({ cell }) => first.has(cell)).length <= sources.length
  );
}

/** Cells that are lit when one part is missing or stands the other way: likely mistakes. */
function mistakenCells(puzzle: BeamlinePuzzle): number[] {
  const { solution } = puzzle;
  const others = solution.flatMap((part) => {
    const rest = solution.filter((one) => one !== part);
    const turned = PIECES.filter(
      (piece) => piece !== part.piece && partOf(piece) === partOf(part.piece),
    );

    return [rest, ...turned.map((piece) => [...rest, { ...part, piece }])];
  });

  return others.flatMap((placed) => [...litCells(puzzle, placed)]);
}

/** Dark sensors kept back for ways that the solver finds. */
const DARKS_FOR_SOLVER = 3;

/**
 * Closes every other way to win with a dark sensor or a wall where only that way has light.
 * Null when one cannot be closed, or when the search takes too long.
 */
function closeOtherWays(
  start: BeamlinePuzzle,
  [fewest, most]: Setup["darks"],
  randomInt: RandomInt,
): BeamlinePuzzle | null {
  let puzzle = start;
  const lit = litCells(puzzle, puzzle.solution);
  const isClosable = (cell: number) => !lit.has(cell) && !takenCells(puzzle).includes(cell);

  const likely = shuffle([...new Set(mistakenCells(puzzle))].filter(isClosable), randomInt);
  puzzle = { ...puzzle, darks: likely.slice(0, Math.max(0, most - DARKS_FOR_SOLVER)) };

  for (let step = 0; step <= most + MOST_NEW_WALLS; step++) {
    const { other, isComplete } = solve(puzzle);

    if (!other) return isComplete && puzzle.darks.length >= fewest ? puzzle : null;

    const cells = [...litCells(puzzle, other)].filter(isClosable);

    if (cells.length === 0) return null;

    const cell = pick(cells, randomInt);
    puzzle =
      puzzle.darks.length < most
        ? { ...puzzle, darks: [...puzzle.darks, cell] }
        : { ...puzzle, walls: [...puzzle.walls, cell] };
  }

  return null;
}

/** What a stage of the journey, or a single round, is made of. */
export function setupOf(mode: Mode, stage: number, randomInt: RandomInt): Setup {
  const first = mode === "journey" ? FIRST_STAGES[stage - 1] : undefined;

  if (first) return first;

  const id =
    mode === "journey" ? (TIER_STARTS.find(([from]) => stage >= from)?.[1] ?? "medium") : mode;
  const { stocks, detectors, base } = TIERS[id];
  const stock = pick(stocks, randomInt);

  return {
    ...base,
    stock,
    detectors: detectors[stock.includes("prism") ? 0 : 1],
    hasPortals: randomInt(2) === 0,
  };
}

/** Lays grids until one is found in which every other way that was found is closed. */
export function create(mode: Mode, reached: number, randomInt: RandomInt): BeamlinePuzzle {
  const stage = mode === "journey" ? reached : 0;

  while (true) {
    const setup = setupOf(mode, stage, randomInt);
    const puzzle = draft({ mode, stage }, setup, randomInt);
    const closed = puzzle && closeOtherWays(puzzle, setup.darks, randomInt);

    if (closed) return closed;
  }
}
