import { type Building, FIGHTERS, ROOM_REACH, type Room } from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import type { EffectOf } from "./dungeon-effect.types";
import { reachBetween } from "./dungeon-map.utils";
import { BUILDING_NAMES } from "./dungeon-names.constants";
import { isMinion, isRoom, restOf } from "./dungeon-rooms.utils";

/** Traps a workshop makes stronger. */
const FORGED: readonly Building[] = ["spikes", "crossbow", "ballista", "vent"];

/**
 * True when a room does something for a building. An arena is no help for who does not fight, and an
 * altar is no help at all.
 */
export function helps(room: Room, kind: Building): boolean {
  switch (room) {
    case "mine":
    case "prison":
    case "altar":
      return false;
    case "workshop":
      return FORGED.includes(kind);
    case "arena":
      return kind in FIGHTERS && isMinion(kind);
    default:
      return isMinion(kind);
  }
}

/** Floor within reach of `cell`, but neither the tile itself nor the throne. */
export const floorWithin = (
  { grounds, throne }: DungeonState,
  cell: number,
  reach: number,
): number[] =>
  grounds.flatMap((ground, at) =>
    ground === "floor" && at !== cell && at !== throne && reachBetween(at, cell) <= reach
      ? [at]
      : [],
  );

/** Tiles of everything the room on `cell` helps now, or of the rooms that help what is there. */
export function partnersOf({ built }: DungeonState, cell: number): number[] {
  const own = built[cell]?.kind;

  if (!own) return [];

  return built.flatMap((item, at) => {
    if (!item || reachBetween(at, cell) > ROOM_REACH) return [];

    const isPartner = isRoom(own)
      ? helps(own, item.kind)
      : isRoom(item.kind) && helps(item.kind, own);

    return isPartner ? [at] : [];
  });
}

/** A text, followed by the names of the rooms among the partners. */
export function withHelpers(
  { built }: DungeonState,
  partners: readonly number[],
  text: string,
): string {
  const names = [...new Set(partners.flatMap((at) => built[at]?.kind ?? []))].map(
    (kind) => BUILDING_NAMES[kind],
  );

  return names.length > 0 ? `${text} Helped by: ${names.join(", ")}.` : text;
}

/** How long the building on `cell` still rests. */
export function restText(state: DungeonState, cell: number): string {
  const rest = restOf(state, cell);

  return rest > 0 ? `Rests ${rest} more ${rest === 1 ? "step" : "steps"}.` : "Ready.";
}

/** Effect of a building that affects no tile. */
export const inWords =
  (text: string): EffectOf =>
  () => ({ tiles: [], partners: [], text });
