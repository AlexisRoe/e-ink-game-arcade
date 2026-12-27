import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { cellCount, type GridSize, ORTHOGONAL, stepFrom, withItem } from "@/utils/grid.utils";

/** Ways to play: a journey of stages, or single rounds of one difficulty. */
export const MODES = ["journey", "medium", "hard", "expert"] as const;

/** A way to play. */
export type Mode = (typeof MODES)[number];

/** Sizes of the grid. */
export const SIZES = {
  small: { cols: 8, rows: 6 },
  medium: { cols: 9, rows: 7 },
  large: { cols: 10, rows: 7 },
} as const satisfies Record<string, GridSize>;

/** Name of a size. */
export type SizeId = keyof typeof SIZES;

/** Names of all sizes. */
const SIZE_IDS = Object.keys(SIZES) as SizeId[];

/** Kinds of light: white comes from a source, the others from a prism. */
export const KINDS = ["white", "solid", "dashed", "dotted"] as const;

/** A kind of light. */
export type Kind = (typeof KINDS)[number];

/** Parts of the stock in display order. */
export const PARTS = [
  "mirror",
  "splitter",
  "prism",
  "filter-solid",
  "filter-dashed",
  "filter-dotted",
] as const;

/** A part of the stock. */
export type Part = (typeof PARTS)[number];

/** Every part in every position: "up" leans like a slash, "down" like a backslash. */
export const PIECES = [
  "mirror-up",
  "mirror-down",
  "splitter-up",
  "splitter-down",
  "prism",
  "filter-solid",
  "filter-dashed",
  "filter-dotted",
] as const;

/** A part as it stands on the grid. */
export type Piece = (typeof PIECES)[number];

/** The light that each filter lets through. */
export const FILTER_KINDS: Readonly<Partial<Record<Piece, Kind>>> = {
  "filter-solid": "solid",
  "filter-dashed": "dashed",
  "filter-dotted": "dotted",
};

/** A piece and where it stands. */
export interface Placed {
  /** Where. */
  readonly cell: number;
  /** What. */
  readonly piece: Piece;
}

/** A source of white light. */
export interface Source {
  /** Where it stands. */
  readonly cell: number;
  /** Where it shines, as an index of `ORTHOGONAL`. */
  readonly dir: number;
}

/** A detector for one kind of light. */
export interface Detector {
  /** Where it stands. */
  readonly cell: number;
  /** The light it needs. */
  readonly kind: Kind;
}

/** What is fixed at the start of a round. */
export interface BeamlinePuzzle {
  /** How it is played. */
  readonly mode: Mode;
  /** Stage of the journey, or 0 for a single round. */
  readonly stage: number;
  /** Size of the grid. */
  readonly size: SizeId;
  /** All sources. */
  readonly sources: readonly Source[];
  /** Cells that stop light. */
  readonly walls: readonly number[];
  /** Cells that no light may touch. */
  readonly darks: readonly number[];
  /** Two cells: light that enters one leaves the other. Empty without portals. */
  readonly portals: readonly number[];
  /** Parts that stand on the grid from the start. */
  readonly fixed: readonly Placed[];
  /** All detectors. */
  readonly detectors: readonly Detector[];
  /** One way to win; its parts are the stock. */
  readonly solution: readonly Placed[];
}

/** Uses a cell, switches the light on, goes back to planning, or asks for help. */
export type BeamlineAction =
  | { readonly type: "tap"; readonly cell: number; readonly part: Part }
  | { readonly type: "light" }
  | { readonly type: "plan" }
  | { readonly type: "hint" }
  | { readonly type: "solve" };

/** Position of a round. */
export interface BeamlineState extends BeamlinePuzzle {
  /** What the player placed, per cell. */
  readonly placed: readonly (Piece | null)[];
  /** The light is on. */
  readonly isLit: boolean;
  /** How often the light was switched on. */
  readonly tries: number;
  /** Hints taken. */
  readonly hints: number;
  /** The player asked for the solution, which ends the round. */
  readonly isSolved: boolean;
  /** Changes since the last light or hint, which undo must not take back. */
  readonly changes: number;
  /** Parts placed, turned or removed. */
  readonly moves: number;
}

/** Light that leaves the middle of a cell. */
export interface Beam {
  /** The cell it leaves. */
  readonly cell: number;
  /** Its direction, as an index of `ORTHOGONAL`. */
  readonly dir: number;
  /** Its kind. */
  readonly kind: Kind;
}

/** Direction after a mirror that leans like a slash, per direction before it. */
const SLASH = [1, 0, 3, 2] as const;

/** Direction after a mirror that leans like a backslash, per direction before it. */
const BACKSLASH = [3, 2, 1, 0] as const;

/** Quarter turns to the right that a prism gives to each kind of split light. */
const PRISM_TURNS: Readonly<Record<Kind, number>> = { white: 0, solid: 0, dashed: 3, dotted: 1 };

/** Number of directions. */
const DIRECTIONS = ORTHOGONAL.length;

/** Degrees between two directions. */
export const ORTHOGONAL_ANGLE = 90;

/** Which part a piece is. */
export function partOf(piece: Piece): Part {
  if (piece === "mirror-up" || piece === "mirror-down") return "mirror";

  if (piece === "splitter-up" || piece === "splitter-down") return "splitter";

  return piece;
}

/** The light that leaves `cell` after light met the piece on it. */
export function meet(piece: Piece, { cell, dir, kind }: Beam): Beam[] {
  const filtered = FILTER_KINDS[piece];

  // White light contains the other three.
  if (filtered) return kind === "white" || kind === filtered ? [{ cell, dir, kind: filtered }] : [];

  if (piece === "prism") {
    const kinds = kind === "white" ? (["solid", "dashed", "dotted"] as const) : [kind];

    return kinds.map((one) => ({ cell, dir: (dir + PRISM_TURNS[one]) % DIRECTIONS, kind: one }));
  }

  const turned = (piece.endsWith("up") ? SLASH : BACKSLASH)[dir] as number;
  const reflected = { cell, dir: turned, kind };

  return partOf(piece) === "mirror" ? [reflected] : [{ cell, dir, kind }, reflected];
}

/** A different number for every beam. */
export const beamKey = ({ cell, dir, kind }: Beam): number =>
  (cell * DIRECTIONS + dir) * KINDS.length + KINDS.indexOf(kind);

/** Light on the grid. */
export interface Light {
  /** Every stretch from the middle of a cell towards the next one. */
  readonly beams: readonly Beam[];
  /** Cells of the detectors that get their light. */
  readonly reached: readonly number[];
  /** Dark sensors that are touched. */
  readonly touched: readonly number[];
}

/** The other end of a portal, or the same cell when it is none. */
export function throughPortal(portals: readonly number[], cell: number): number {
  const index = portals.indexOf(cell);

  return index < 0 ? cell : (portals[1 - index] ?? cell);
}

/** Follows the light of all sources through the given pieces until it is stopped. */
export function trace(grid: Omit<BeamlinePuzzle, "solution">, placed: readonly Placed[]): Light {
  const { sources, walls, darks, portals, fixed, detectors } = grid;
  const pieces = new Map([...fixed, ...placed].map(({ cell, piece }) => [cell, piece]));
  const wanted = new Map(detectors.map(({ cell, kind }) => [cell, kind]));
  const blocked = new Set([...walls, ...sources.map(({ cell }) => cell)]);
  const beams = new Map<number, Beam>();
  const reached = new Set<number>();
  const touched = new Set<number>();
  const pending: Beam[] = sources.map(({ cell, dir }) => ({ cell, dir, kind: "white" }));

  for (let beam = pending.pop(); beam; beam = pending.pop()) {
    const key = beamKey(beam);

    if (beams.has(key)) continue;

    beams.set(key, beam);

    const cell = stepFrom(SIZES[grid.size], beam.cell, ORTHOGONAL[beam.dir] ?? [0, 0]);

    if (cell === null || blocked.has(cell)) continue;

    if (darks.includes(cell)) {
      touched.add(cell);

      continue;
    }

    const kind = wanted.get(cell);

    if (kind) {
      if (kind === beam.kind) reached.add(cell);

      continue;
    }

    const next = { ...beam, cell: throughPortal(portals, cell) };
    const piece = pieces.get(cell);
    pending.push(...(piece ? meet(piece, next) : [next]));
  }

  return { beams: [...beams.values()], reached: [...reached], touched: [...touched] };
}

/** True when every detector has its light and no dark sensor is touched. */
export const isRight = (
  { detectors }: Pick<BeamlinePuzzle, "detectors">,
  { reached, touched }: Light,
): boolean => reached.length === detectors.length && touched.length === 0;

/** The pieces of the player with their cells. */
const placedOf = ({ placed }: BeamlineState): Placed[] =>
  placed.flatMap((piece, cell) => (piece ? { cell, piece } : []));

/** The light of a round, no matter whether it is switched on. */
export const lightOf = (state: BeamlineState): Light => trace(state, placedOf(state));

/** A count of zero for every part. */
export const noParts = (): Record<Part, number> => ({
  mirror: 0,
  splitter: 0,
  prism: 0,
  "filter-solid": 0,
  "filter-dashed": 0,
  "filter-dotted": 0,
});

/** Parts of the stock that are not on the grid. */
export function partsLeft(state: BeamlineState): Readonly<Record<Part, number>> {
  const left = noParts();

  for (const { piece } of state.solution) left[partOf(piece)] += 1;

  for (const { piece } of placedOf(state)) left[partOf(piece)] -= 1;

  return left;
}

/** The empty grid in the dark. */
export const start = (puzzle: BeamlinePuzzle): BeamlineState => ({
  ...puzzle,
  placed: new Array<Piece | null>(cellCount(SIZES[puzzle.size])).fill(null),
  isLit: false,
  tries: 0,
  hints: 0,
  isSolved: false,
  changes: 0,
  moves: 0,
});

/** Won when the light is on and everything is right. Only asking for the solution loses. */
export function outcome(state: BeamlineState): Outcome | null {
  if (state.isSolved) return "lost";

  return state.isLit && isRight(state, lightOf(state)) ? "won" : null;
}

/** Cells the player cannot use. */
export const takenCells = ({
  sources,
  walls,
  darks,
  portals,
  fixed,
  detectors,
}: Omit<BeamlinePuzzle, "solution">): number[] => [
  ...walls,
  ...darks,
  ...portals,
  ...[...sources, ...fixed, ...detectors].map(({ cell }) => cell),
];

/** What a tap makes of a cell; undefined when it does nothing. */
function tapped(state: BeamlineState, cell: number, part: Part): Piece | null | undefined {
  const piece = state.placed[cell];

  if (piece === "mirror-up") return "mirror-down";

  if (piece === "splitter-up") return "splitter-down";

  if (piece) return null;

  if (partsLeft(state)[part] === 0) return undefined;

  return part === "mirror" || part === "splitter" ? `${part}-up` : part;
}

/** Puts one part where the solution has it, and takes away what is wrong there or missing. */
function giveHint(state: BeamlineState): BeamlineState | null {
  const missing = state.solution.find(({ cell, piece }) => state.placed[cell] !== piece);

  if (!missing) return null;

  const part = partOf(missing.piece);
  const placed = [...state.placed];
  placed[missing.cell] = null;

  if (partsLeft({ ...state, placed })[part] === 0) {
    const wrong = placed.findIndex(
      (piece, cell) =>
        piece !== null &&
        partOf(piece) === part &&
        !state.solution.some((one) => one.cell === cell && one.piece === piece),
    );
    placed[wrong] = null;
  }

  placed[missing.cell] = missing.piece;

  return { ...state, placed, hints: state.hints + 1, changes: 0 };
}

/** The grid with the stored solution and the light on. */
function showSolution(state: BeamlineState): BeamlineState {
  const placed = state.placed.map(
    (_, cell) => state.solution.find((one) => one.cell === cell)?.piece ?? null,
  );

  return { ...state, placed, isLit: true, isSolved: true };
}

/** Changes the plan while it is dark, or switches the light. */
export function apply(state: BeamlineState, action: BeamlineAction): BeamlineState | null {
  if (outcome(state)) return null;

  if (action.type === "plan") return state.isLit ? { ...state, isLit: false, changes: 0 } : null;

  if (action.type === "solve") return showSolution(state);

  if (state.isLit) return null;

  if (action.type === "light") return { ...state, isLit: true, tries: state.tries + 1 };

  if (action.type === "hint") return giveHint(state);

  if (action.cell >= state.placed.length || takenCells(state).includes(action.cell)) return null;

  const piece = tapped(state, action.cell, action.part);

  if (piece === undefined) return null;

  return {
    ...state,
    placed: withItem(state.placed, action.cell, piece),
    changes: state.changes + 1,
    moves: state.moves + 1,
  };
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is BeamlineAction {
  if (!isObject(value)) return false;

  if (value.type === "tap") {
    return isInt(value.cell, 0, Number.MAX_SAFE_INTEGER) && isOneOf(value.part, PARTS);
  }

  return isOneOf(value.type, ["light", "plan", "hint", "solve"]);
}

/** True for a list whose items pass the check. */
const isListOf = <T>(value: unknown, isItem: (item: unknown) => item is T): value is T[] =>
  Array.isArray(value) && value.every(isItem);

/** True for a stored grid that its solution wins. */
export function isPuzzle(value: unknown): value is BeamlinePuzzle {
  if (!isObject(value) || !isOneOf(value.size, SIZE_IDS)) return false;

  const last = cellCount(SIZES[value.size]) - 1;
  const isCell = (cell: unknown): cell is number => isInt(cell, 0, last);
  const isPlaced = (item: unknown): item is Placed =>
    isObject(item) && isCell(item.cell) && isOneOf(item.piece, PIECES);
  const isSource = (item: unknown): item is Source =>
    isObject(item) && isCell(item.cell) && isInt(item.dir, 0, DIRECTIONS - 1);
  const isDetector = (item: unknown): item is Detector =>
    isObject(item) && isCell(item.cell) && isOneOf(item.kind, KINDS);
  const { mode, stage, size, sources, walls, darks, portals, fixed, detectors, solution } = value;

  if (
    !isOneOf(mode, MODES) ||
    !isInt(stage, 0, Number.MAX_SAFE_INTEGER) ||
    !isListOf(darks, isCell) ||
    !isListOf(portals, isCell) ||
    !(portals.length === 0 || portals.length === 2) ||
    !isListOf(sources, isSource) ||
    !isListOf(walls, isCell) ||
    !isListOf(fixed, isPlaced) ||
    !isListOf(detectors, isDetector) ||
    !isListOf(solution, isPlaced) ||
    detectors.length === 0
  ) {
    return false;
  }

  const puzzle = { mode, stage, size, sources, walls, darks, portals, fixed, detectors };
  const cells = [...takenCells(puzzle), ...solution.map(({ cell }) => cell)];

  return (
    new Set(cells).size === cells.length &&
    !isRight(puzzle, trace(puzzle, [])) &&
    isRight(puzzle, trace(puzzle, solution))
  );
}
