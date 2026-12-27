import type { DungeonState } from "./dungeon.types";

/** What something built has an effect on. */
export interface Effect {
  /** Tiles on which it hurts, holds or lures heroes, or helps others. */
  readonly tiles: readonly number[];
  /** Tiles of what a room helps now, or of the rooms that help this building. */
  readonly partners: readonly number[];
  /** The same in words. */
  readonly text: string;
}

/** Works out the effect of the building on `cell`, which is of the kind the function is for. */
export type EffectOf = (state: DungeonState, cell: number) => Effect;
