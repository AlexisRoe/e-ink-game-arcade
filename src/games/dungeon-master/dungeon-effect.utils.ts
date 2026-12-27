import {
  ARENA_DAMAGE,
  COOLDOWNS,
  FIGHTERS,
  MINE_GOLD,
  type Minion,
  ROOM_REACH,
  type Room,
  SKELETON,
  SKELETONS_MOST,
  SPELL,
} from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import { isRoom } from "./dungeon.utils";
import { distancesTo, reachBetween, wayTo } from "./dungeon-map.utils";
import { BUILDING_NAMES } from "./dungeon-names.constants";
import { damageOf } from "./dungeon-raid.utils";
import { isMinion, restOf } from "./dungeon-rooms.utils";

/** What something built has an effect on. */
export interface Effect {
  /** Tiles on which it hurts, holds or lures heroes, or helps minions. */
  readonly tiles: readonly number[];
  /** Tiles of the minions a room helps now, or of the rooms that help a minion. */
  readonly partners: readonly number[];
  /** The same in words. */
  readonly text: string;
}

/** True when a room does something for a minion. A necromancer does not fight, so no arena helps. */
const helps = (room: Room, minion: Minion): boolean =>
  room !== "mine" && !(room === "arena" && minion === "necromancer");

/** Works out what the building on `cell` affects; null when there is none. */
export function effectOf(state: DungeonState, cell: number): Effect | null {
  const { grounds, built, entrance, treasure, throne } = state;
  const kind = built[cell]?.kind;

  if (!kind) return null;

  const damage = damageOf(state, cell);
  const floorWithin = (reach: number) =>
    grounds.flatMap((ground, at) =>
      ground === "floor" && at !== cell && at !== throne && reachBetween(at, cell) <= reach
        ? [at]
        : [],
    );

  if (kind === "mine") {
    return {
      tiles: [],
      partners: [],
      text: `Brings ${MINE_GOLD.least} to ${MINE_GOLD.most} gold after every wave, wherever it is. It affects no tiles.`,
    };
  }

  if (kind === "spikes") {
    return { tiles: [cell], partners: [], text: `${damage} damage per step to all on this tile.` };
  }

  if (kind === "tar") {
    const steps = built[cell]?.level ?? 1;

    return {
      tiles: [cell],
      partners: [],
      text: `Holds heroes on this tile for ${steps} ${steps === 1 ? "step" : "steps"}.`,
    };
  }

  if (kind === "decoy") {
    const tiles = wayTo(distancesTo(state, cell), entrance);

    return {
      tiles,
      partners: [],
      text:
        tiles.length > 0
          ? `Lures every hero here until its ${built[cell]?.health} health are gone. Then it vanishes.`
          : "No hero can get here, so it lures nobody. Dig a way to it.",
    };
  }

  if (isRoom(kind)) {
    const partners = built.flatMap((item, at) =>
      item && isMinion(item.kind) && helps(kind, item.kind) && reachBetween(at, cell) <= ROOM_REACH
        ? [at]
        : [],
    );
    const rest = restOf(state, cell);
    const ready = rest > 0 ? `Rests ${rest} more ${rest === 1 ? "step" : "steps"}.` : "Ready.";
    const help = {
      kitchen: `Heals minions on the marked tiles, then rests ${COOLDOWNS.kitchen} steps. ${ready}`,
      arena: `+${ARENA_DAMAGE} damage per level for minions on the marked tiles.`,
      crypt: `Revives a minion on the marked tiles, then rests ${COOLDOWNS.crypt} steps. ${ready}`,
    }[kind];

    return {
      // Nothing can be placed on the entrance and the treasure.
      tiles: floorWithin(ROOM_REACH).filter((at) => at !== entrance && at !== treasure),
      partners,
      text: `${help} Helping ${partners.length} now.`,
    };
  }

  const partners = isMinion(kind)
    ? built.flatMap((item, at) =>
        item && isRoom(item.kind) && helps(item.kind, kind) && reachBetween(at, cell) <= ROOM_REACH
          ? [at]
          : [],
      )
    : [];
  const helpers = [...new Set(partners.flatMap((at) => built[at]?.kind ?? []))].map(
    (room) => BUILDING_NAMES[room],
  );

  const helped = helpers.length > 0 && `Helped by: ${helpers.join(", ")}.`;

  if (kind === "necromancer") {
    const most = SKELETONS_MOST[built[cell]?.level ?? 1];

    return {
      tiles: [],
      partners,
      text: [
        `Raises a skeleton every ${SKELETON.every} steps, up to ${most} at a time. Remains of heroes: ${state.remains}.`,
        helped,
      ]
        .filter(Boolean)
        .join(" "),
    };
  }

  const attack =
    kind === "wizard"
      ? `Ice (${damage} damage, holds), fire (${damage} for ${SPELL.burning} steps) or plasma (${damage * SPELL.plasma} to all on a tile).`
      : `${damage} damage per step to one hero on the marked tiles.`;

  return {
    tiles: floorWithin(FIGHTERS[kind].reach),
    partners,
    text: [attack, helped].filter(Boolean).join(" "),
  };
}
