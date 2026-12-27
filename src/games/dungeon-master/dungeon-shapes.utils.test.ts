import { describe, expect, it } from "vitest";
import { CLASSIC } from "@/test/dungeon.utils";
import { seededRandom } from "@/test/random.utils";
import { range } from "@/utils/grid.utils";
import { MAP, SHAPES, TILES } from "./dungeon.constants";
import type { DungeonPuzzle } from "./dungeon.types";
import { apply, isPuzzle, start } from "./dungeon.utils";
import { bestWork, create } from "./dungeon-create.utils";
import { besides, distancesTo, heroWay, wayTo } from "./dungeon-map.utils";
import { LAYOUTS } from "./dungeon-shapes.utils";

/** Drawn layouts per shape. */
const MANY = 100;

/** The mountain around a layout, all of plain rock. */
function mountain(shape: "fork" | "cavern", seed: number): DungeonPuzzle {
  const { floor, ...places } = LAYOUTS[shape](seededRandom(seed));

  return {
    ...CLASSIC,
    ...places,
    level: "easy",
    seed: 1,
    shape,
    grounds: range(TILES).map((cell) => (floor.has(cell) ? "floor" : "rock")),
  };
}

/** Ways to the treasure and to the throne. */
const waysOf = (puzzle: Pick<DungeonPuzzle, "grounds" | "entrance" | "treasure" | "throne">) =>
  [puzzle.treasure, puzzle.throne].map((goal) =>
    wayTo(distancesTo(puzzle, goal), puzzle.entrance),
  ) as [number[], number[]];

it.each(SHAPES)("makes playable mountains: %s", (shape) => {
  for (const seed of range(5)) {
    const puzzle = create({ level: "easy", shape }, seededRandom(seed));

    expect(isPuzzle(puzzle)).toBe(true);
    expect(puzzle.shape).toBe(shape);
  }
});

describe("a fork", () => {
  it("leads to the treasure and to the throne on different branches", () => {
    for (const seed of range(MANY)) {
      const puzzle = mountain("fork", seed);
      const [toTreasure, toThrone] = waysOf(puzzle);
      const shared = toTreasure.filter((cell) => toThrone.includes(cell));
      const all = heroWay({ ...puzzle, built: [] });

      expect(isPuzzle(puzzle)).toBe(true);
      // Only the tiles before the ways part.
      expect(shared).toEqual(toTreasure.slice(0, shared.length));
      expect(shared.length).toBeLessThan(MAP.cols / 2);
      expect(new Set(all)).toEqual(new Set([...toTreasure, ...toThrone]));
    }
  });

  it("sends everybody along one branch when the other one is filled", () => {
    for (const seed of range(MANY / 10)) {
      const state = start(mountain("fork", seed));
      const [toTreasure, toThrone] = waysOf(state);

      for (const [own, other] of [
        [toTreasure, toThrone],
        [toThrone, toTreasure],
      ] as const) {
        // The first tile after the ways part.
        const cell = own.find((tile) => !other.includes(tile)) as number;
        const next = apply(state, { type: "fill", cell });

        expect(next).not.toBeNull();

        if (!next) continue;

        const [one, two] = waysOf(next);
        const shared = one.filter((tile) => two.includes(tile));

        expect(shared.length).toBeGreaterThan(MAP.cols / 2);
      }
    }
  });

  it("is closed on one side by the simple plan before it builds", () => {
    const state = start(mountain("fork", 1));
    const first = bestWork(state);

    expect(first?.type).toBe("fill");
    expect(bestWork(apply(state, first as NonNullable<typeof first>) ?? state)?.type).toBe("build");
  });
});

describe("a cavern", () => {
  it("has an open space with rocks to build in beside the way", () => {
    for (const seed of range(MANY)) {
      const puzzle = mountain("cavern", seed);
      const way = heroWay({ ...puzzle, built: [] });
      const isRock = (cell: number) => puzzle.grounds[cell] === "rock";
      const walls = new Set(way.flatMap((cell) => besides(cell).filter(isRock)));
      const pillars = range(TILES).filter(
        (cell) => isRock(cell) && besides(cell).length === 4 && !besides(cell).some(isRock),
      );

      expect(isPuzzle(puzzle)).toBe(true);
      expect(walls.size).toBeGreaterThanOrEqual(8);
      expect(pillars).toHaveLength(4);
    }
  });

  it("becomes a winding way with two walls for a few gold", () => {
    const { cols, rows } = MAP;

    for (const seed of range(MANY)) {
      let state = start(mountain("cavern", seed));
      const before = heroWay(state).length;
      const floorOf = (x: number) =>
        range(rows)
          .map((y) => y * cols + x)
          .filter((cell) => state.grounds[cell] === "floor");
      // The first column of the open space; the rocks stand in every second one after it.
      const left = range(cols).find((x) => floorOf(x).length > 1) ?? 0;
      const isDown = state.entrance < state.throne;
      // The first wall is open where the heroes want to go, the second one where they came from.
      const fills = [
        isDown ? floorOf(left + 1).slice(0, -1) : floorOf(left + 1).slice(1),
        isDown ? floorOf(left + 3).slice(1) : floorOf(left + 3).slice(0, -1),
      ].flat();

      for (const cell of fills) {
        const next = apply(state, { type: "fill", cell });

        expect(next).not.toBeNull();

        state = next ?? state;
      }

      expect(fills.length).toBeLessThanOrEqual(8);
      expect(heroWay(state).length).toBeGreaterThanOrEqual(before + 4);
    }
  });
});
