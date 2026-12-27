import type { Outcome } from "@/arcade/game.types";
import { isIndexList, isInt, isObject, isOneOf } from "@/storage/guards.utils";
import {
  ALL_AROUND,
  cellCount,
  type GridSize,
  neighbours,
  range,
  withItem,
} from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** Names of the field sizes. */
export const FIELD_IDS = ["small", "medium", "large"] as const;

/** Name of a field size. */
export type FieldId = (typeof FIELD_IDS)[number];

/** Size and number of mines per field. */
export const FIELDS: Readonly<Record<FieldId, GridSize & { readonly mines: number }>> = {
  small: { cols: 9, rows: 9, mines: 10 },
  medium: { cols: 15, rows: 10, mines: 24 },
  large: { cols: 19, rows: 12, mines: 42 },
};

/** What is fixed at the start of a round. */
export interface MinesweeperPuzzle {
  /** Size of the field. */
  readonly field: FieldId;
  /**
   * Every cell in random order. The mines are the first ones that are not next to the
   * first dug cell, so the first tap is always safe.
   */
  readonly order: readonly number[];
}

/** Digs a cell up, or sets or removes its flag. */
export interface MinesweeperAction {
  /** What to do. */
  readonly type: "dig" | "flag";
  /** Where. */
  readonly cell: number;
}

/** Position of a round. */
export interface MinesweeperState extends MinesweeperPuzzle {
  /** Mines per cell; null until the first cell is dug up. */
  readonly mines: readonly boolean[] | null;
  /** Cells dug up. */
  readonly open: readonly boolean[];
  /** Cells with a flag. */
  readonly flags: readonly boolean[];
  /** A mine was dug up. */
  readonly exploded: boolean;
  /** Number of cells dug up by a tap. */
  readonly digs: number;
}

/** A new field. */
export function create(field: FieldId, randomInt: RandomInt): MinesweeperPuzzle {
  return { field, order: shuffle(range(cellCount(FIELDS[field])), randomInt) };
}

/** True for a stored puzzle with a complete list of cells. */
export function isPuzzle(value: unknown): value is MinesweeperPuzzle {
  if (!isObject(value) || !isOneOf(value.field, FIELD_IDS)) return false;

  const count = cellCount(FIELDS[value.field]);

  return isIndexList(value.order, count) && value.order.length === count;
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is MinesweeperAction {
  return (
    isObject(value) &&
    isOneOf(value.type, ["dig", "flag"]) &&
    isInt(value.cell, 0, Number.MAX_SAFE_INTEGER)
  );
}

/** Untouched field. */
export function start({ field, order }: MinesweeperPuzzle): MinesweeperState {
  const nowhere = order.map(() => false);

  return { field, order, mines: null, open: nowhere, flags: nowhere, exploded: false, digs: 0 };
}

/** Mines around a cell. */
export function minesAround({ field, mines }: MinesweeperState, cell: number): number {
  return neighbours(FIELDS[field], cell, ALL_AROUND).filter((next) => mines?.[next]).length;
}

/** Lays the mines away from the first dug cell. */
function layMines({ field, order }: MinesweeperPuzzle, first: number): boolean[] {
  const safe = [first, ...neighbours(FIELDS[field], first, ALL_AROUND)];
  const mined = new Set(order.filter((cell) => !safe.includes(cell)).slice(0, FIELDS[field].mines));

  return order.map((_, cell) => mined.has(cell));
}

/** Opens cells, and everything around a cell without mines next to it. */
function openFrom(state: MinesweeperState, cells: readonly number[]): MinesweeperState {
  const open = [...state.open];
  const queue = [...cells];
  let exploded = state.exploded;

  for (let cell = queue.pop(); cell !== undefined; cell = queue.pop()) {
    if (open[cell] || state.flags[cell]) continue;

    open[cell] = true;

    if (state.mines?.[cell]) exploded = true;
    else if (minesAround(state, cell) === 0) {
      queue.push(...neighbours(FIELDS[state.field], cell, ALL_AROUND));
    }
  }

  return { ...state, open, exploded, digs: state.digs + 1 };
}

/** All cells without a mine are open. */
const isCleared = ({ mines, open }: MinesweeperState): boolean =>
  mines?.every((mine, cell) => mine || open[cell]) ?? false;

/** Lost with a dug up mine, won when only mines are left. */
export function outcome(state: MinesweeperState): Outcome | null {
  if (state.exploded) return "lost";

  return isCleared(state) ? "won" : null;
}

/** Digs or flags. Digging an open number with all its flags set opens the cells around it. */
export function apply(
  state: MinesweeperState,
  { type, cell }: MinesweeperAction,
): MinesweeperState | null {
  if (cell >= state.open.length || outcome(state)) return null;

  if (type === "flag") {
    return state.open[cell]
      ? null
      : { ...state, flags: withItem(state.flags, cell, !state.flags[cell]) };
  }

  if (state.flags[cell]) return null;

  if (!state.open[cell]) {
    return openFrom({ ...state, mines: state.mines ?? layMines(state, cell) }, [cell]);
  }

  const around = neighbours(FIELDS[state.field], cell, ALL_AROUND);
  const flagged = around.filter((next) => state.flags[next]).length;
  const closed = around.filter((next) => !state.open[next] && !state.flags[next]);

  if (closed.length === 0 || flagged !== minesAround(state, cell)) return null;

  return openFrom(state, closed);
}

/** Mines without a flag; negative with too many flags. */
export function minesLeft({ field, flags }: MinesweeperState): number {
  return FIELDS[field].mines - flags.filter(Boolean).length;
}
