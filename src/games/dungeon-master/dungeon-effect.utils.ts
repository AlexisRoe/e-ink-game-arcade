import {
  ARENA_DAMAGE,
  type Building,
  COOLDOWNS,
  FIGHTERS,
  MINE_GOLD,
  ROOM_REACH,
  SKELETON,
  SKELETONS_MOST,
  SPELL,
} from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import { damageOf } from "./dungeon-damage.utils";
import type { Effect, EffectOf } from "./dungeon-effect.types";
import { floorWithin, inWords, partnersOf, withHelpers } from "./dungeon-effect-parts.utils";
import { SUPPORT_EFFECTS } from "./dungeon-effect-support.utils";
import { TRAP_EFFECTS } from "./dungeon-effect-traps.utils";
import { distancesTo, wayTo } from "./dungeon-map.utils";
import { restOf } from "./dungeon-rooms.utils";

/** Something that strikes heroes in reach. */
const fighter =
  (kind: keyof typeof FIGHTERS, textOf: (damage: number) => string): EffectOf =>
  (state, cell) => {
    const partners = partnersOf(state, cell);

    return {
      tiles: floorWithin(state, cell, FIGHTERS[kind].reach),
      partners,
      text: withHelpers(state, partners, textOf(damageOf(state, cell))),
    };
  };

/** What most fighters do. */
const strikesOne = (damage: number) => `${damage} damage per step to one hero on the marked tiles.`;

/** A room that helps the minions around it. `textOf` gets its rest in words. */
const helper =
  (textOf: (ready: string) => string): EffectOf =>
  (state, cell) => {
    const { entrance, treasure } = state;
    const partners = partnersOf(state, cell);
    const rest = restOf(state, cell);
    const ready = rest > 0 ? `Rests ${rest} more ${rest === 1 ? "step" : "steps"}.` : "Ready.";

    return {
      // Nothing can be placed on the entrance and the treasure.
      tiles: floorWithin(state, cell, ROOM_REACH).filter(
        (at) => at !== entrance && at !== treasure,
      ),
      partners,
      text: `${textOf(ready)} Helping ${partners.length} now.`,
    };
  };

/** What every kind of building does. */
const EFFECTS: Readonly<Record<Building, EffectOf>> = {
  spikes: (state, cell) => {
    const partners = partnersOf(state, cell);
    const text = `${damageOf(state, cell)} damage per step to all on this tile.`;

    return { tiles: [cell], partners, text: withHelpers(state, partners, text) };
  },
  tar: ({ built }, cell) => {
    const steps = built[cell]?.level ?? 1;

    return {
      tiles: [cell],
      partners: [],
      text: `Holds heroes on this tile for ${steps} ${steps === 1 ? "step" : "steps"}.`,
    };
  },
  crossbow: fighter("crossbow", strikesOne),
  decoy: (state, cell) => {
    const tiles = wayTo(distancesTo(state, cell), state.entrance);

    return {
      tiles,
      partners: [],
      text:
        tiles.length > 0
          ? `Lures every hero here until its ${state.built[cell]?.health} health are gone. Then it vanishes.`
          : "No hero can get here, so it lures nobody. Dig a way to it.",
    };
  },
  goblin: fighter("goblin", strikesOne),
  imp: fighter("imp", strikesOne),
  orc: fighter("orc", strikesOne),
  wizard: fighter(
    "wizard",
    (damage) =>
      `Ice (${damage} damage, holds), fire (${damage} for ${SPELL.burning} steps) or plasma (${damage * SPELL.plasma} to all on a tile).`,
  ),
  necromancer: (state, cell) => {
    const partners = partnersOf(state, cell);
    const most = SKELETONS_MOST[state.built[cell]?.level ?? 1];
    const text = `Raises a skeleton every ${SKELETON.every} steps, up to ${most} at a time. Remains of heroes: ${state.remains}.`;

    return { tiles: [], partners, text: withHelpers(state, partners, text) };
  },
  kitchen: helper(
    (ready) => `Heals minions on the marked tiles, then rests ${COOLDOWNS.kitchen} steps. ${ready}`,
  ),
  arena: helper(() => `+${ARENA_DAMAGE} damage per level for minions on the marked tiles.`),
  crypt: helper(
    (ready) =>
      `Revives a minion on the marked tiles, then rests ${COOLDOWNS.crypt} steps. ${ready}`,
  ),
  mine: inWords(
    `Brings ${MINE_GOLD.least} to ${MINE_GOLD.most} gold after every wave, wherever it is. It affects no tiles.`,
  ),
  ...TRAP_EFFECTS,
  ...SUPPORT_EFFECTS,
};

/** Works out what the building on `cell` affects; null when there is none. */
export function effectOf(state: DungeonState, cell: number): Effect | null {
  const kind = state.built[cell]?.kind;

  return kind ? EFFECTS[kind](state, cell) : null;
}
