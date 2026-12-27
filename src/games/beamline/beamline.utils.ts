import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { cellCount, type GridSize, ORTHOGONAL, stepFrom, withItem } from "@/utils/grid.utils";

/** Names of the levels, from easy to hard. */
export const LEVEL_IDS = ["easy", "normal", "hard", "expert"] as const;

/** Name of a level. */
export type LevelId = (typeof LEVEL_IDS)[number];

/** Size of the grid per level. */
export const SIZES: Readonly<Record<LevelId, GridSize>> = {
  easy: { cols: 8, rows: 6 },
  normal: { cols: 9, rows: 7 },
  hard: { cols: 10, rows: 7 },
  expert: { cols: 10, rows: 7 },
};

/** Kinds of light: white comes from a source, the others from a prism. */
export const KINDS = ["white", "solid", "dashed", "dotted"] as const;

/** A kind of light. */
export type Kind = (typeof KINDS)[number];

/** Parts of the stock in display order. */
export const PARTS = ["mirror", "splitter", "prism"] as const;

/** A part of the stock. */
export type Part = (typeof PARTS)[number];

/** Every part in every position: "up" leans like a slash, "down" like a backslash. */
export const PIECES = [
  "mirror-up",
  "mirror-down",
  "splitter-up",
  "splitter-down",
  "prism",
] as const;

/** A part as it stands on the grid. */
export type Piece = (typeof PIECES)[number];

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
  /** The level, which sets the size. */
  readonly level: LevelId;
  /** All sources. */
  readonly sources: readonly Source[];
  /** Cells that stop light. */
  readonly walls: readonly number[];
  /** Parts that stand on the grid from the start. */
  readonly fixed: readonly Placed[];
  /** All detectors. */
  readonly detectors: readonly Detector[];
  /** One way to win; its parts are the stock. */
  readonly solution: readonly Placed[];
}

/** Uses a cell, switches the light on, or goes back to planning. */
export type BeamlineAction =
  | { readonly type: "tap"; readonly cell: number; readonly part: Part }
  | { readonly type: "light" }
  | { readonly type: "plan" };

/** Position of a round. */
export interface BeamlineState extends BeamlinePuzzle {
  /** What the player placed, per cell. */
  readonly placed: readonly (Piece | null)[];
  /** The light is on. */
  readonly isLit: boolean;
  /** How often the light was switched on. */
  readonly tries: number;
  /** Changes since the light was last on. */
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
const PRISM_TURNS = { solid: 0, dashed: 3, dotted: 1 } as const;

/** Number of directions. */
const DIRECTIONS = ORTHOGONAL.length;

/** Degrees between two directions. */
export const ORTHOGONAL_ANGLE = 90;

/** Which part a piece is. */
export const partOf = (piece: Piece): Part =>
  piece === "prism" ? piece : piece.startsWith("mirror") ? "mirror" : "splitter";

/** The light that leaves `cell` after light met the piece on it. */
export function meet(piece: Piece, { cell, dir, kind }: Beam): Beam[] {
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
}

/** Follows the light of all sources through the given pieces until it is stopped. */
export function trace(
  { level, sources, walls, fixed, detectors }: Omit<BeamlinePuzzle, "solution">,
  placed: readonly Placed[],
): Light {
  const pieces = new Map([...fixed, ...placed].map(({ cell, piece }) => [cell, piece]));
  const wanted = new Map(detectors.map(({ cell, kind }) => [cell, kind]));
  const blocked = new Set([...walls, ...sources.map(({ cell }) => cell)]);
  const beams = new Map<number, Beam>();
  const reached = new Set<number>();
  const pending: Beam[] = sources.map(({ cell, dir }) => ({ cell, dir, kind: "white" }));

  for (let beam = pending.pop(); beam; beam = pending.pop()) {
    const key = beamKey(beam);

    if (beams.has(key)) continue;

    beams.set(key, beam);

    const cell = stepFrom(SIZES[level], beam.cell, ORTHOGONAL[beam.dir] ?? [0, 0]);

    if (cell === null || blocked.has(cell)) continue;

    const kind = wanted.get(cell);

    if (kind) {
      if (kind === beam.kind) reached.add(cell);

      continue;
    }

    const next = { ...beam, cell };
    const piece = pieces.get(cell);
    pending.push(...(piece ? meet(piece, next) : [next]));
  }

  return { beams: [...beams.values()], reached: [...reached] };
}

/** The pieces of the player with their cells. */
const placedOf = ({ placed }: BeamlineState): Placed[] =>
  placed.flatMap((piece, cell) => (piece ? { cell, piece } : []));

/** The light of a round, no matter whether it is switched on. */
export const lightOf = (state: BeamlineState): Light => trace(state, placedOf(state));

/** Parts of the stock that are not on the grid. */
export function partsLeft(state: BeamlineState): Readonly<Record<Part, number>> {
  const left = { mirror: 0, splitter: 0, prism: 0 };

  for (const { piece } of state.solution) left[partOf(piece)] += 1;

  for (const { piece } of placedOf(state)) left[partOf(piece)] -= 1;

  return left;
}

/** The empty grid in the dark. */
export const start = (puzzle: BeamlinePuzzle): BeamlineState => ({
  ...puzzle,
  placed: new Array<Piece | null>(cellCount(SIZES[puzzle.level])).fill(null),
  isLit: false,
  tries: 0,
  changes: 0,
  moves: 0,
});

/** Won when the light is on and reaches every detector. Nobody can lose. */
export const outcome = (state: BeamlineState): Outcome | null =>
  state.isLit && lightOf(state).reached.length === state.detectors.length ? "won" : null;

/** Cells the player cannot use. */
export const takenCells = ({
  sources,
  walls,
  fixed,
  detectors,
}: Omit<BeamlinePuzzle, "solution">): number[] => [
  ...walls,
  ...[...sources, ...fixed, ...detectors].map(({ cell }) => cell),
];

/** What a tap makes of a cell; undefined when it does nothing. */
function tapped(state: BeamlineState, cell: number, part: Part): Piece | null | undefined {
  const piece = state.placed[cell];

  if (piece === "mirror-up") return "mirror-down";

  if (piece === "splitter-up") return "splitter-down";

  if (piece) return null;

  if (partsLeft(state)[part] === 0) return undefined;

  return part === "prism" ? part : `${part}-up`;
}

/** Changes the plan while it is dark, or switches the light. */
export function apply(state: BeamlineState, action: BeamlineAction): BeamlineState | null {
  if (action.type === "plan") {
    return state.isLit && !outcome(state) ? { ...state, isLit: false, changes: 0 } : null;
  }

  if (state.isLit) return null;

  if (action.type === "light") return { ...state, isLit: true, tries: state.tries + 1 };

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

  return value.type === "light" || value.type === "plan";
}

/** True for a list whose items pass the check. */
const isListOf = <T>(value: unknown, isItem: (item: unknown) => item is T): value is T[] =>
  Array.isArray(value) && value.every(isItem);

/** True for a stored grid that its solution wins. */
export function isPuzzle(value: unknown): value is BeamlinePuzzle {
  if (!isObject(value) || !isOneOf(value.level, LEVEL_IDS)) return false;

  const last = cellCount(SIZES[value.level]) - 1;
  const isCell = (cell: unknown): cell is number => isInt(cell, 0, last);
  const isPlaced = (item: unknown): item is Placed =>
    isObject(item) && isCell(item.cell) && isOneOf(item.piece, PIECES);
  const isSource = (item: unknown): item is Source =>
    isObject(item) && isCell(item.cell) && isInt(item.dir, 0, DIRECTIONS - 1);
  const isDetector = (item: unknown): item is Detector =>
    isObject(item) && isCell(item.cell) && isOneOf(item.kind, KINDS);
  const { level, sources, walls, fixed, detectors, solution } = value;

  if (
    !isListOf(sources, isSource) ||
    !isListOf(walls, isCell) ||
    !isListOf(fixed, isPlaced) ||
    !isListOf(detectors, isDetector) ||
    !isListOf(solution, isPlaced) ||
    detectors.length === 0
  ) {
    return false;
  }

  const puzzle = { level, sources, walls, fixed, detectors };
  const cells = [...takenCells(puzzle), ...solution.map(({ cell }) => cell)];

  return (
    new Set(cells).size === cells.length &&
    trace(puzzle, []).reached.length < detectors.length &&
    trace(puzzle, solution).reached.length === detectors.length
  );
}
