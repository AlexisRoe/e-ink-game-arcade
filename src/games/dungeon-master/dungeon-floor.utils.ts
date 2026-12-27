import { withItem } from "@/utils/grid.utils";
import type { DungeonState } from "./dungeon.types";

/** What happens to a hero right after it has walked onto its tile, e.g. on a trapdoor. */
export const onEnter = (state: DungeonState, _heroId: number): DungeonState => state;

/**
 * What happens when heroes have just taken the last health of what is built on `cell`. An emptied
 * gold chest is gone for good, and the next hero already walks on; a fallen minion stays.
 */
export function onBroken(state: DungeonState, cell: number): DungeonState {
  return state.built[cell]?.kind === "decoy"
    ? { ...state, built: withItem(state.built, cell, null) }
    : state;
}
