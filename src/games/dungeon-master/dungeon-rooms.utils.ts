import {
  type Building,
  COOLDOWNS,
  DECOY_HEALTH,
  DOOR_HEALTH,
  HUNGRY,
  type Master,
  MINE_GOLD,
  MINION_HEALTH,
  MINIONS,
  type Minion,
  REST,
  ROOM_REACH,
  ROOMS,
  type Room,
  WALL_WEAPONS,
} from "./dungeon.constants";
import type { Built, DungeonState } from "./dungeon.types";
import { hasRoom, isTaken, reachBetween } from "./dungeon-map.utils";
import { MASTER_RULES } from "./dungeon-masters.constants";
import { drawAt } from "./dungeon-waves.utils";

/** True for a room. */
export const isRoom = (kind: string): kind is Room => (ROOMS as readonly string[]).includes(kind);

/** True for buildings that are set into the rock instead of on the floor. */
export const isInRock = (kind: Building): boolean =>
  isRoom(kind) || (WALL_WEAPONS as readonly string[]).includes(kind);

/** True for something that blocks the way and fights. */
export const isMinion = (kind: string): kind is Minion =>
  (MINIONS as readonly string[]).includes(kind);

/** Full health of something built; only minions, gold chests and doors have any. */
export function fullHealth({ kind, level }: Pick<Built, "kind" | "level">, master: Master): number {
  if (kind === "decoy") return DECOY_HEALTH * level;

  if (kind === "door") return DOOR_HEALTH * level;

  return isMinion(kind)
    ? Math.round(MINION_HEALTH[kind] * MASTER_RULES[master].minionHealth) * level
    : 0;
}

/** Steps until a room or a necromancer can act again; 0 when it is ready. */
export const restOf = (
  { built, clock }: Pick<DungeonState, "built" | "clock">,
  cell: number,
): number => Math.max(0, (built[cell]?.readyAt ?? 0) - clock);

/**
 * Lets rested kitchens heal and crypts revive. During a fight a kitchen waits until a minion really
 * needs it. A crypt brings back one minion at a time, as soon as its tile is free.
 */
export function runRooms(state: DungeonState): DungeonState {
  const { master } = state;
  const built = [...state.built];

  for (const [cell, room] of state.built.entries()) {
    if (!room || !(room.kind === "kitchen" || room.kind === "crypt")) continue;

    if (restOf(state, cell) > 0) continue;

    const near = built.flatMap((item, at) =>
      item && isMinion(item.kind) && reachBetween(at, cell) <= ROOM_REACH ? [{ item, at }] : [],
    );
    const wounded = near.filter(
      ({ item }) => item.health > 0 && item.health < fullHealth(item, master),
    );
    const isCalled =
      state.heroes.length === 0 ||
      wounded.some(({ item }) => item.health < fullHealth(item, master) * HUNGRY);
    const helped =
      room.kind === "kitchen"
        ? wounded.filter(() => isCalled)
        : near.filter(({ item, at }) => item.health === 0 && !isTaken(state, at)).slice(0, 1);

    if (helped.length === 0) continue;

    for (const { item, at } of helped) built[at] = { ...item, health: fullHealth(item, master) };

    built[cell] = { ...room, readyAt: state.clock + COOLDOWNS[room.kind] };
  }

  return { ...state, built };
}

/**
 * The minions after a wave: the wounded rest, and the fallen come back one level lower, or not at
 * all from the first level. Next to a crypt they wait for it instead.
 */
export function recover(state: DungeonState): (Built | null)[] {
  const { master } = state;

  return state.built.map((item, cell) => {
    if (!item || !isMinion(item.kind)) return item;

    if (item.health === 0) {
      if (hasRoom(state, cell, "crypt")) return item;

      const weaker = { ...item, level: item.level - 1 };

      return weaker.level === 0 ? null : { ...weaker, health: fullHealth(weaker, master) };
    }

    return { ...item, health: Math.min(fullHealth(item, master), item.health + REST * item.level) };
  });
}

/** Gold all mines bring after the current wave. */
export function minedGold({ built, seed, beaten }: DungeonState): number {
  const { least, most } = MINE_GOLD;

  return built.reduce(
    (sum, item, cell) =>
      item?.kind === "mine" ? sum + least + drawAt(most - least + 1, seed, beaten, cell) : sum,
    0,
  );
}
