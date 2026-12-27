/** Size of a board. */
export interface GridSize {
  /** Cells per row. */
  readonly cols: number;
  /** Cells per column. */
  readonly rows: number;
}

/** Column and row steps to the four neighbours: up, right, down, left. */
export const ORTHOGONAL: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

/** Column and row steps to the four diagonal neighbours. */
export const DIAGONAL: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

/** Column and row steps to all eight neighbours. */
export const ALL_AROUND = [...ORTHOGONAL, ...DIAGONAL];

/** Number of cells. */
export const cellCount = ({ cols, rows }: GridSize): number => cols * rows;

/** Whole numbers from 0 up to, but not including, `count`. */
export const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/** Cell reached from `cell` by a step, or null beyond the edge. Cells count row by row. */
export function stepFrom(
  { cols, rows }: GridSize,
  cell: number,
  [dx, dy]: readonly [number, number],
): number | null {
  const x = (cell % cols) + dx;
  const y = Math.floor(cell / cols) + dy;

  return x >= 0 && x < cols && y >= 0 && y < rows ? y * cols + x : null;
}

/** Existing cells next to `cell` in the given directions. */
export function neighbours(
  size: GridSize,
  cell: number,
  steps: readonly (readonly [number, number])[],
): number[] {
  return steps.flatMap((step) => stepFrom(size, cell, step) ?? []);
}

/** Copy of `list` with one item replaced. */
export function withItem<T>(list: readonly T[], index: number, item: T): T[] {
  const copy = [...list];
  copy[index] = item;

  return copy;
}

/** Position in words, e.g. "Row 2, column 3". */
export function cellName(cell: number, cols: number): string {
  return `Row ${Math.floor(cell / cols) + 1}, column ${(cell % cols) + 1}`;
}
