import type { EffectOf } from "./dungeon-effect.types";
import { inWords } from "./dungeon-effect-parts.utils";
import { BUILDING_HINTS } from "./dungeon-names.constants";

/** Effects of the workshop, the prison and the altar. */
export const SUPPORT_EFFECTS: Readonly<Record<"workshop" | "prison" | "altar", EffectOf>> = {
  workshop: inWords(BUILDING_HINTS.workshop),
  prison: inWords(BUILDING_HINTS.prison),
  altar: inWords(BUILDING_HINTS.altar),
};
