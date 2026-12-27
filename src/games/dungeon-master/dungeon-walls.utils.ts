import { withItem } from "@/utils/grid.utils";
import { BALLISTA, VENT } from "./dungeon.constants";
import type { DungeonPuzzle, DungeonState, Hero } from "./dungeon.types";
import { byUrgency, damageOf, hurt, ignited } from "./dungeon-damage.utils";
import { besides, reachBetween } from "./dungeon-map.utils";
import { restOf } from "./dungeon-rooms.utils";

/** The floor in a straight line from `cell` in each direction, as far as no rock is in the way. */
export const linesFrom = ({ grounds }: Pick<DungeonPuzzle, "grounds">, cell: number): number[][] =>
  besides(cell).map((first) => {
    const line: number[] = [];
    const step = first - cell;

    // Only a neighbour goes on, so that a line never jumps from one edge of the map to the other.
    for (
      let at = first, from = cell;
      grounds[at] === "floor" && besides(from).includes(at);
      from = at, at += step
    ) {
      line.push(at);
    }

    return line;
  });

/** Lets what is on `cell` rest. */
const rested = (state: DungeonState, cell: number, steps: number): DungeonState => {
  const item = state.built[cell];

  return item
    ? { ...state, built: withItem(state.built, cell, { ...item, readyAt: state.clock + steps }) }
    : state;
};

/** Shoots along the line with the most urgent hero, and hits everybody in it. */
function shoot(
  state: DungeonState,
  cell: number,
  order: (a: Hero, b: Hero) => number,
): DungeonState {
  const target = linesFrom(state, cell)
    .map((line) => state.heroes.filter(({ at }) => line.includes(at)).sort(order))
    .filter(([first]) => first !== undefined)
    .sort(([a], [b]) => (a && b ? order(a, b) : 0))[0];

  return target ? rested(hurt(state, target, damageOf(state, cell)), cell, BALLISTA.every) : state;
}

/** Sets every hero next to the vent on fire. */
function blaze(state: DungeonState, cell: number): DungeonState {
  const isNear = ({ at }: Hero) => reachBetween(at, cell) <= VENT.reach;

  if (!state.heroes.some(isNear)) return state;

  const damage = damageOf(state, cell);
  const heroes = state.heroes.map((hero) =>
    isNear(hero) ? ignited(hero, damage, VENT.burning) : hero,
  );

  return rested({ ...state, heroes }, cell, VENT.rest);
}

/**
 * Lets every ballista and flame vent strike. It comes after the other traps and the minions, and
 * before the master.
 */
export function fireWalls(state: DungeonState): DungeonState {
  const walls = state.built.flatMap((item, cell) =>
    (item?.kind === "ballista" || item?.kind === "vent") && restOf(state, cell) === 0
      ? [{ cell, kind: item.kind }]
      : [],
  );

  if (walls.length === 0 || state.heroes.length === 0) return state;

  const order = byUrgency(state);

  return walls.reduce(
    (now, { cell, kind }) => (kind === "ballista" ? shoot(now, cell, order) : blaze(now, cell)),
    state,
  );
}
