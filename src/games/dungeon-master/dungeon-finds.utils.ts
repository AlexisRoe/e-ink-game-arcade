import type { RandomInt } from "@/utils/random.utils";
import type { DungeonPuzzle, DungeonState, Find } from "./dungeon.types";

/** Hides finds in the rock of a new mountain. It draws last, so the mountain stays the same. */
export const placeFinds = (
  _puzzle: Omit<DungeonPuzzle, "finds">,
  _randomInt: RandomInt,
): readonly Find[] => [];

/** Gives the player what was hidden in `cell`, which has just been dug. */
export const unearth = (state: DungeonState, _cell: number): DungeonState => state;
