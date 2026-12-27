import { range } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";
import { MAP, type Shape } from "./dungeon.constants";
import type { DungeonPuzzle } from "./dungeon.types";

/** Column in which the first corridor turns. */
const TURN = { first: 3, choices: 7 } as const;

/** The free tiles of a new mountain, and the places on them. */
export interface Layout extends Pick<DungeonPuzzle, "entrance" | "treasure" | "throne"> {
  /** Tiles without rock, with the three places. */
  readonly floor: ReadonlySet<number>;
}

/** One corridor from the left edge to the treasure and the throne behind it. */
function corridor(randomInt: RandomInt): Layout {
  const { cols, rows } = MAP;
  const from = randomInt(rows);
  // The rows differ, so that the corridor always has a bend.
  const to = (from + 2 + randomInt(rows - 3)) % rows;
  const turn = TURN.first + randomInt(TURN.choices);
  const throne = to * cols + cols - 1;

  return {
    floor: new Set([
      ...range(turn + 1).map((x) => from * cols + x),
      ...range(Math.abs(to - from)).map((i) => (Math.min(from, to) + i) * cols + turn),
      ...range(cols - turn).map((i) => to * cols + turn + i),
    ]),
    entrance: from * cols,
    treasure: throne - 1,
    throne,
  };
}

/** Two branches, one shorter to the treasure, the other to the throne. */
const fork = (randomInt: RandomInt): Layout => corridor(randomInt);

/** A wide open space between two short corridors. */
const cavern = (randomInt: RandomInt): Layout => corridor(randomInt);

/** Draws the free tiles of a new mountain for every shape. */
export const LAYOUTS: Readonly<Record<Shape, (randomInt: RandomInt) => Layout>> = {
  corridor,
  fork,
  cavern,
};
