import { range } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";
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

/** Straight line of tiles between two places given as column and row, with both ends. */
function line([x1, y1]: readonly [number, number], [x2, y2]: readonly [number, number]): number[] {
  const length = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));

  return range(length + 1).map(
    (i) => (y1 + Math.sign(y2 - y1) * i) * MAP.cols + x1 + Math.sign(x2 - x1) * i,
  );
}

/**
 * Where a fork parts, where its branches change their row, and where they meet again: first column
 * and number of choices. The rows count from the edge the branch is close to.
 */
const FORK = {
  entrance: { first: 4, choices: 2 },
  part: { first: 2, choices: 3 },
  shift: { first: 6, choices: 3 },
  meet: { first: 10, choices: 3 },
  row: { first: 0, choices: 2 },
} as const;

/** Draws one of the columns or rows of a shape. */
const pick = (
  { first, choices }: { readonly first: number; readonly choices: number },
  randomInt: RandomInt,
): number => first + randomInt(choices);

/**
 * Two branches that part behind the entrance and meet again at the far side. The treasure lies at
 * the end of one and the throne at the end of the other. The branches stay so far apart that each
 * is the shorter way to its own end, whatever is drawn.
 */
function fork(randomInt: RandomInt): Layout {
  const { cols, rows } = MAP;
  const from = pick(FORK.entrance, randomInt);
  const part = pick(FORK.part, randomInt);
  const meet = pick(FORK.meet, randomInt);

  /** Rows of a branch, before and after its shift by one row at most. */
  const branch = (isTop: boolean) => {
    const edge = pick(FORK.row, randomInt);
    const lines = [edge + randomInt(2), edge + randomInt(2)] as const;
    const [before, after] = isTop ? lines : ([rows - 1 - lines[0], rows - 1 - lines[1]] as const);
    const shift = pick(FORK.shift, randomInt);

    return {
      end: after * cols + cols - 1,
      after,
      tiles: [
        ...line([part, from], [part, before]),
        ...line([part, before], [shift, before]),
        ...line([shift, before], [shift, after]),
        ...line([shift, after], [cols - 1, after]),
      ],
    };
  };
  const top = branch(true);
  const bottom = branch(false);
  const [treasure, throne] = randomInt(2) === 0 ? [top.end, bottom.end] : [bottom.end, top.end];

  return {
    floor: new Set([
      ...line([0, from], [part, from]),
      ...top.tiles,
      ...bottom.tiles,
      ...line([meet, top.after], [meet, bottom.after]),
    ]),
    entrance: from * cols,
    treasure,
    throne,
  };
}

/** Size and place of a cavern, and the single rocks that stand in it. */
const CAVERN = {
  left: { first: 2, choices: 2 },
  width: { first: 7, choices: 2 },
  top: { first: 1, choices: 4 },
  height: 5,
  pillars: 4,
} as const;

/**
 * A wide open space between two short corridors on its opposite sides. Single rocks in it hold
 * buildings for the rock; they never touch each other or the edge, so they close no way.
 */
function cavern(randomInt: RandomInt): Layout {
  const { cols } = MAP;
  const left = pick(CAVERN.left, randomInt);
  const width = pick(CAVERN.width, randomInt);
  const top = pick(CAVERN.top, randomInt);
  const isDown = randomInt(2) === 0;
  const near = top + randomInt(2);
  const far = top + CAVERN.height - 1 - randomInt(2);
  const [from, to] = isDown ? [near, far] : [far, near];
  const space = range(CAVERN.height).flatMap((y) =>
    line([left, top + y], [left + width - 1, top + y]),
  );
  // Every second tile of the inner rows, so that there is always floor between two of them.
  const places = [1, CAVERN.height - 2].flatMap((y) =>
    range(Math.floor((width - 1) / 2)).map((i) => (top + y) * cols + left + 1 + 2 * i),
  );
  const pillars = new Set(shuffle(places, randomInt).slice(0, CAVERN.pillars));
  const throne = to * cols + cols - 1;

  return {
    floor: new Set([
      ...line([0, from], [left, from]),
      ...space.filter((cell) => !pillars.has(cell)),
      ...line([left + width - 1, to], [cols - 1, to]),
    ]),
    entrance: from * cols,
    treasure: throne - 1,
    throne,
  };
}

/** Draws the free tiles of a new mountain for every shape. */
export const LAYOUTS: Readonly<Record<Shape, (randomInt: RandomInt) => Layout>> = {
  corridor,
  fork,
  cavern,
};
