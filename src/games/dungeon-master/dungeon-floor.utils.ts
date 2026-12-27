import { withItem } from "@/utils/grid.utils";
import { BLAST, BOSSES, TRAPDOOR_REST } from "./dungeon.constants";
import type { DungeonState, Hero } from "./dungeon.types";
import { hurt, withHero } from "./dungeon-damage.utils";
import { reachBetween } from "./dungeon-map.utils";
import { restOf } from "./dungeon-rooms.utils";

/** True for a hero a trapdoor can drop: no boss, without a chest, and not for the second time. */
const canFall = ({ kind, hasChest, hasFallen }: Hero): boolean =>
  !hasChest && !hasFallen && !(BOSSES as readonly string[]).includes(kind);

/**
 * What happens to a hero right after it has walked onto its tile. A rested trapdoor sends it back
 * to the entrance.
 */
export function onEnter(state: DungeonState, heroId: number): DungeonState {
  const hero = state.heroes.find(({ id }) => id === heroId);

  if (!hero) return state;

  const item = state.built[hero.at];

  if (item?.kind !== "trapdoor" || restOf(state, hero.at) > 0 || !canFall(hero)) return state;

  const readyAt = state.clock + (TRAPDOOR_REST[item.level] ?? 0);

  return withHero(
    { ...state, built: withItem(state.built, hero.at, { ...item, readyAt }) },
    { ...hero, at: state.entrance, hasFallen: true },
  );
}

/**
 * What happens when heroes have just taken the last health of what is built on `cell`. An emptied
 * gold chest and a broken door are gone for good, and the next hero already walks on. A fallen
 * minion stays, and a bomber explodes.
 */
export function onBroken(state: DungeonState, cell: number): DungeonState {
  const item = state.built[cell];

  switch (item?.kind) {
    case "decoy":
    case "door":
      return { ...state, built: withItem(state.built, cell, null) };
    case "bomber": {
      const targets = state.heroes.filter(({ at }) => reachBetween(at, cell) <= BLAST.reach);

      return hurt(state, targets, BLAST.damage * item.level);
    }
    default:
      return state;
  }
}
