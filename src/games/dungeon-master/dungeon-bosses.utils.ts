import { GOLEM_ARMOUR, GUARD_REACH } from "./dungeon.constants";
import type { DungeonState, Hero } from "./dungeon.types";
import { reachBetween } from "./dungeon-map.utils";

/** Who strikes: the master with his own hands, or anything else in the dungeon. */
export type Attacker = "master" | "dungeon";

/** The hero who takes the king's damage: the first that came among those next to him, if any. */
const guardOf = ({ heroes }: Pick<DungeonState, "heroes">, king: Hero): Hero | undefined =>
  heroes
    .filter(({ id, at }) => id !== king.id && reachBetween(at, king.at) <= GUARD_REACH)
    .sort((a, b) => a.id - b.id)[0];

/**
 * Damage every hero takes when `targets` are hit, by the number of the hero. Stone protects a golem
 * from everybody but the master, and a guard takes the damage of the king, also on top of his own.
 */
export function damagePerHero(
  state: Pick<DungeonState, "heroes">,
  targets: readonly Hero[],
  damage: number,
  attacker: Attacker,
): ReadonlyMap<number, number> {
  const taken = new Map<number, number>();

  for (const target of targets) {
    const victim = (target.kind === "king" && guardOf(state, target)) || target;
    const armour = victim.kind === "golem" && attacker !== "master" ? GOLEM_ARMOUR : 0;
    taken.set(victim.id, (taken.get(victim.id) ?? 0) + Math.max(0, damage - armour));
  }

  return taken;
}
