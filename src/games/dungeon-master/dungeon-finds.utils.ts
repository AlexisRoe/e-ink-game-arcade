import { range, withItem } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";
import { FIND_KINDS, FINDS, type FindKind, type Master, TILES } from "./dungeon.constants";
import type { DungeonPuzzle, DungeonState, Find } from "./dungeon.types";
import { besides } from "./dungeon-map.utils";
import { MASTER_RULES } from "./dungeon-masters.constants";

/** Tiles to dig from the floor to every tile, itself included; infinite behind granite. */
export function diggingTo(grounds: DungeonPuzzle["grounds"]): readonly number[] {
  const steps = grounds.map((ground) => (ground === "floor" ? 0 : Number.POSITIVE_INFINITY));
  const queue = range(TILES).filter((cell) => grounds[cell] === "floor");

  for (let cell = queue.shift(); cell !== undefined; cell = queue.shift()) {
    for (const next of besides(cell)) {
      if (grounds[next] === "granite" || steps[next] !== Number.POSITIVE_INFINITY) continue;

      steps[next] = (steps[cell] ?? 0) + 1;
      queue.push(next);
    }
  }

  return steps;
}

/** One find of every kind. A master without lightning has no use for a scroll. */
const kindsFor = (master: Master): readonly FindKind[] =>
  FIND_KINDS.map((kind) =>
    kind === "scroll" && !MASTER_RULES[master].hasLightning ? "voucher" : kind,
  );

/**
 * Hides one find of every kind in plain rock that can be dug, away from the floor. There are fewer
 * when the mountain has no room. It draws last, so the mountain stays the same.
 */
export function placeFinds(
  { grounds, master }: Pick<DungeonPuzzle, "grounds" | "master">,
  randomInt: RandomInt,
): readonly Find[] {
  const digging = diggingTo(grounds);
  const places = range(TILES).filter((cell) => {
    const steps = digging[cell] ?? 0;

    return grounds[cell] === "rock" && steps >= FINDS.distance && Number.isFinite(steps);
  });
  const cells = shuffle(places, randomInt);
  const kinds = shuffle(kindsFor(master), randomInt);

  return cells.slice(0, FINDS.count).flatMap((cell, i) => {
    const kind = kinds[i];

    return kind ? [{ cell, kind }] : [];
  });
}

/** Gives the player what was hidden in `cell`, which has just been dug. */
export function unearth(state: DungeonState, cell: number): DungeonState {
  const find = state.finds.find((other) => other.cell === cell);

  if (!find) return state;

  const found = { ...state, finds: state.finds.filter((other) => other !== find) };

  switch (find.kind) {
    case "trap":
      return {
        ...found,
        built: withItem(state.built, cell, {
          kind: "spikes",
          level: FINDS.trapLevel,
          health: 0,
          readyAt: 0,
          held: 0,
        }),
      };
    case "scroll":
      return { ...found, extraBolts: state.extraBolts + 1, bolts: state.bolts + 1 };
    case "voucher":
      return state.hasVoucher
        ? { ...found, gold: state.gold + FINDS.spareVoucher }
        : { ...found, hasVoucher: true };
  }
}
