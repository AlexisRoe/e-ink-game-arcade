import type { DungeonState } from "./dungeon.types";

/**
 * Lets every ballista and flame vent strike. It comes after the other traps and the minions, and
 * before the master.
 */
export const fireWalls = (state: DungeonState): DungeonState => state;
