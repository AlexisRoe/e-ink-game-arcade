import { ALTAR, PRISON, ROOM_REACH, WORKSHOP_DAMAGE } from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import type { EffectOf } from "./dungeon-effect.types";
import { floorWithin, partnersOf, restText } from "./dungeon-effect-parts.utils";
import { reachBetween } from "./dungeon-map.utils";
import { isMinion } from "./dungeon-rooms.utils";

/** Tiles in reach of a room on which something can be built. */
const buildable = (state: DungeonState, cell: number): number[] =>
  floorWithin(state, cell, ROOM_REACH).filter(
    (at) => at !== state.entrance && at !== state.treasure,
  );

/** Effects of the workshop, the prison and the altar. */
export const SUPPORT_EFFECTS: Readonly<Record<"workshop" | "prison" | "altar", EffectOf>> = {
  workshop: (state, cell) => {
    const partners = partnersOf(state, cell);

    return {
      tiles: buildable(state, cell),
      partners,
      text: `+${WORKSHOP_DAMAGE} damage for spikes and weapons in the rock, up to ${ROOM_REACH} tiles away. Helping ${partners.length} now.`,
    };
  },
  prison: (state, cell) => ({
    // Heroes can also fall on the entrance and the treasure.
    tiles: floorWithin(state, cell, ROOM_REACH),
    partners: [],
    text: `Holds ${state.built[cell]?.held ?? 0} of ${PRISON.most} heroes. Takes those that fall on the marked tiles, but no golem or king. ${state.isWave ? "Nobody is released during a wave." : "Ransom or trade them before the next wave."}`,
  }),
  altar: (state, cell) => ({
    tiles: buildable(state, cell),
    partners: state.built.flatMap((item, at) =>
      item && isMinion(item.kind) && reachBetween(at, cell) <= ROOM_REACH ? [at] : [],
    ),
    text: `During a wave, tap a minion on the marked tiles to sacrifice it for ${ALTAR.bolts} lightning per level. It needs half its health. ${restText(state, cell)}`,
  }),
};
