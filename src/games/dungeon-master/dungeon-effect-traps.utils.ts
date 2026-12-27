import type { EffectOf } from "./dungeon-effect.types";
import { inWords } from "./dungeon-effect-parts.utils";
import { BUILDING_HINTS } from "./dungeon-names.constants";

/** Effects of the ballista, the flame vent, the trapdoor, the door and the bomber. */
export const TRAP_EFFECTS: Readonly<
  Record<"ballista" | "vent" | "trapdoor" | "door" | "bomber", EffectOf>
> = {
  ballista: inWords(BUILDING_HINTS.ballista),
  vent: inWords(BUILDING_HINTS.vent),
  trapdoor: inWords(BUILDING_HINTS.trapdoor),
  door: inWords(BUILDING_HINTS.door),
  bomber: inWords(BUILDING_HINTS.bomber),
};
