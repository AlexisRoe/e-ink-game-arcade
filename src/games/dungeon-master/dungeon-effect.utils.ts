import { FIGHTERS, ROOM_EFFECT, ROOM_REACH } from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import { isRoom } from "./dungeon.utils";
import { distancesTo, reachBetween, wayTo } from "./dungeon-map.utils";
import { BUILDING_NAMES } from "./dungeon-names.constants";
import { damageOf, isMinion } from "./dungeon-raid.utils";

/** What something built has an effect on. */
export interface Effect {
  /** Tiles on which it hurts, holds or lures heroes, or helps minions. */
  readonly tiles: readonly number[];
  /** Tiles of the minions a room helps now, or of the rooms that help a minion. */
  readonly partners: readonly number[];
  /** The same in words. */
  readonly text: string;
}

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
      text: `Brings ${ROOM_EFFECT.mine} gold after every raid, wherever it is. It affects no tiles.`,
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
      item && isMinion(item.kind) && reachBetween(at, cell) <= ROOM_REACH ? [at] : [],
    );
    const help = {
      kitchen: "Heals minions on the marked tiles after a raid.",
      arena: `+${ROOM_EFFECT.arena} damage per level for minions on the marked tiles.`,
      crypt: "Minions fallen on the marked tiles keep their level.",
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
        item && isRoom(item.kind) && item.kind !== "mine" && reachBetween(at, cell) <= ROOM_REACH
          ? [at]
          : [],
      )
    : [];
  const helpers = [...new Set(partners.flatMap((at) => built[at]?.kind ?? []))].map(
    (room) => BUILDING_NAMES[room],
  );

  return {
    tiles: floorWithin(FIGHTERS[kind].reach),
    partners,
    text: [
      `${damage} damage per step to one hero on the marked tiles.`,
      helpers.length > 0 && `Helped by: ${helpers.join(", ")}.`,
    ]
      .filter(Boolean)
      .join(" "),
  };
}
