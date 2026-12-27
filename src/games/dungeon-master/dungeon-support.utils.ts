import type { DungeonState, Hero } from "./dungeon.types";

/** More damage per level for the trap on `cell` from a workshop close to it. */
export const workshopBonus = (_state: Pick<DungeonState, "built">, _cell: number): number => 0;

/** What is left of defeated heroes after the prisons took theirs. */
interface Captured {
  /** State with the new prisoners. */
  readonly state: DungeonState;
  /** Heroes that were not captured, and so leave remains. */
  readonly left: readonly Hero[];
}

/** Locks defeated heroes up in prisons close to where they fell. */
export const capture = (state: DungeonState, fallen: readonly Hero[]): Captured => ({
  state,
  left: fallen,
});

/** Sells all prisoners of the prison on `cell` for gold; null when it is not possible. */
export const ransom = (_state: DungeonState, _cell: number): DungeonState | null => null;

/** Trades prisoners of the prison on `cell` for life of the master; null when not possible. */
export const trade = (_state: DungeonState, _cell: number): DungeonState | null => null;

/** Sacrifices the minion on `cell` to an altar for lightning; null when it is not possible. */
export const sacrifice = (_state: DungeonState, _cell: number): DungeonState | null => null;

/** True when the prisoners of the prison on `cell` can be sold now. */
export const canRansom = (_state: DungeonState, _cell: number): boolean => false;

/** True when prisoners of the prison on `cell` can be traded for life now. */
export const canTrade = (_state: DungeonState, _cell: number): boolean => false;

/** Lightning the minion on `cell` would bring if it was sacrificed now; 0 when it cannot be. */
export const sacrificeOf = (_state: DungeonState, _cell: number): number => 0;
