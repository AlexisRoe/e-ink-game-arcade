import { BALLISTA, BLAST, TRAPDOOR_REST, VENT } from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import { damageOf } from "./dungeon-damage.utils";
import type { EffectOf } from "./dungeon-effect.types";
import { floorWithin, partnersOf, withHelpers } from "./dungeon-effect-parts.utils";
import { restOf } from "./dungeon-rooms.utils";
import { linesFrom } from "./dungeon-walls.utils";

/** Whether something can act now, in words. */
function readiness(state: DungeonState, cell: number): string {
  const rest = restOf(state, cell);

  return rest > 0 ? `Rests ${rest} more ${rest === 1 ? "step" : "steps"}.` : "Ready.";
}

/** Effects of the ballista, the flame vent, the trapdoor, the door and the bomber. */
export const TRAP_EFFECTS: Readonly<
  Record<"ballista" | "vent" | "trapdoor" | "door" | "bomber", EffectOf>
> = {
  ballista: (state, cell) => {
    const partners = partnersOf(state, cell);
    const text = `${damageOf(state, cell)} damage every ${BALLISTA.every} steps to all heroes in one of the marked lines.`;

    return {
      tiles: linesFrom(state, cell)
        .flat()
        .filter((at) => at !== state.throne),
      partners,
      text: withHelpers(state, partners, text),
    };
  },
  vent: (state, cell) => {
    const partners = partnersOf(state, cell);
    const text = `Sets all on the marked tiles on fire: ${damageOf(state, cell)} damage for ${VENT.burning} steps. Then it rests ${VENT.rest} steps. ${readiness(state, cell)}`;

    return {
      tiles: floorWithin(state, cell, VENT.reach),
      partners,
      text: withHelpers(state, partners, text),
    };
  },
  trapdoor: (state, cell) => ({
    tiles: [cell],
    partners: [],
    text: `Sends a hero back to the entrance, but nobody twice, no boss and nobody with a chest. Then it rests ${TRAPDOOR_REST[state.built[cell]?.level ?? 1]} steps. ${readiness(state, cell)}`,
  }),
  door: (state, cell) => ({
    tiles: [cell],
    partners: [],
    text: `Stops the heroes until its ${state.built[cell]?.health} health are gone. Then it is broken for good.`,
  }),
  bomber: (state, cell) => {
    const partners = partnersOf(state, cell);
    const text = `Explodes when it falls: ${BLAST.damage * (state.built[cell]?.level ?? 1)} damage to all on the marked tiles.`;

    return {
      tiles: floorWithin(state, cell, BLAST.reach),
      partners,
      text: withHelpers(state, partners, text),
    };
  },
};
