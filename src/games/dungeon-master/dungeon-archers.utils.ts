import { withItem } from "@/utils/grid.utils";
import { ARROWS } from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import { onBroken } from "./dungeon-floor.utils";
import { reachBetween } from "./dungeon-map.utils";
import { isMinion } from "./dungeon-rooms.utils";

/** Tile of the closest minion that stands in reach of an archer on `from`, or null. */
function targetOf({ built }: Pick<DungeonState, "built">, from: number): number | null {
  const targets = built.flatMap((item, cell) =>
    item && isMinion(item.kind) && item.health > 0 && reachBetween(cell, from) <= ARROWS.reach
      ? [cell]
      : [],
  );

  return targets.sort((a, b) => reachBetween(a, from) - reachBetween(b, from))[0] ?? null;
}

/**
 * Lets every archer that is not held up shoot the closest minion, also one beside the way. Doors,
 * gold chests and skeletons are no targets.
 */
export function shootMinions(state: DungeonState): DungeonState {
  let now = state;

  for (const { id, kind, stuck } of state.heroes) {
    // The blast of a bomber can take an archer before its turn.
    const archer = kind === "archer" && stuck === 0 && now.heroes.find((hero) => hero.id === id);

    if (!archer) continue;

    const cell = targetOf(now, archer.at);
    const item = cell === null ? null : now.built[cell];

    if (cell === null || !item) continue;

    const health = Math.max(0, item.health - ARROWS.damage);
    now = { ...now, built: withItem(now.built, cell, { ...item, health }) };

    if (health === 0) now = onBroken(now, cell);
  }

  return now;
}
