import { withItem } from "@/utils/grid.utils";
import { SKELETON, SKELETONS_MOST } from "./dungeon.constants";
import type { DungeonState, Skeleton } from "./dungeon.types";
import { distancesTo, nextTile } from "./dungeon-map.utils";
import { restOf } from "./dungeon-rooms.utils";

/** Lets every rested necromancer raise a skeleton from the remains of a hero. */
export function raiseSkeletons(state: DungeonState): DungeonState {
  if (state.heroes.length === 0) return state;

  let now = state;

  for (const [cell, item] of state.built.entries()) {
    if (item?.kind !== "necromancer" || item.health === 0 || now.remains === 0) continue;

    const own = now.skeletons.filter(({ from }) => from === cell).length;

    if (own >= (SKELETONS_MOST[item.level] ?? 0) || restOf(now, cell) > 0) continue;

    const skeleton: Skeleton = {
      id: now.skeletons.reduce((most, { id }) => Math.max(most, id), 0) + 1,
      health: SKELETON.health,
      at: cell,
      from: cell,
    };
    now = {
      ...now,
      remains: now.remains - 1,
      skeletons: [...now.skeletons, skeleton],
      built: withItem(now.built, cell, { ...item, readyAt: now.clock + SKELETON.every }),
    };
  }

  return now;
}

/**
 * Moves every skeleton one tile towards the closest hero, or lets it strike a hero beside it.
 * Skeletons pass minions, and traps do nothing to them.
 */
export function moveSkeletons(
  state: DungeonState,
  strike: (state: DungeonState, heroId: number, damage: number) => DungeonState,
): DungeonState {
  let now = state;

  for (const skeleton of state.skeletons) {
    const distances = distancesTo(now, skeleton.at);
    const stepsTo = (at: number) => distances[at] ?? Number.POSITIVE_INFINITY;
    const target = now.heroes.reduce<DungeonState["heroes"][number] | null>(
      (best, hero) => (stepsTo(hero.at) < (best ? stepsTo(best.at) : Infinity) ? hero : best),
      null,
    );

    if (!target) continue;

    if (stepsTo(target.at) <= 1) {
      now = strike(now, target.id, SKELETON.damage);
      continue;
    }

    const at = nextTile(distancesTo(now, target.at), skeleton.at) ?? skeleton.at;
    now = {
      ...now,
      skeletons: now.skeletons.map((other) =>
        other.id === skeleton.id ? { ...other, at } : other,
      ),
    };
  }

  return now;
}
