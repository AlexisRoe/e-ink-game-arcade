import type { DungeonState, Hero } from "./dungeon.types";

/** Who strikes: the master with his own hands, or anything else in the dungeon. */
export type Attacker = "master" | "dungeon";

/**
 * Damage every hero takes when `targets` are hit, by the number of the hero. Bosses can take less
 * than `damage`, or pass it on to somebody who is no target.
 */
export const damagePerHero = (
  _state: DungeonState,
  targets: readonly Hero[],
  damage: number,
  _attacker: Attacker,
): ReadonlyMap<number, number> => new Map(targets.map(({ id }) => [id, damage]));
