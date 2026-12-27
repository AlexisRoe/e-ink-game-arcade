import { CLASSIC } from "@/test/dungeon.utils";
import { range } from "@/utils/grid.utils";
import { type Building, MAP, TILES } from "./dungeon.constants";
import type { DungeonState } from "./dungeon.types";
import { apply, start } from "./dungeon.utils";
import { effectOf } from "./dungeon-effect.utils";

/** Row 3 is a straight corridor to the treasure and the throne. */
const ROW = 3 * MAP.cols;
const ABOVE = ROW - MAP.cols;
const END = ROW + MAP.cols - 1;
const empty: DungeonState = {
  ...start({
    ...CLASSIC,
    level: "easy",
    grounds: range(TILES).map((cell) => (cell >= ROW && cell <= END ? "floor" : "rock")),
    entrance: ROW,
    treasure: END - 1,
    throne: END,
    seed: 7,
  }),
  gold: 500,
};
const withBuilt = (...items: [Building, number][]) =>
  items.reduce((state, [kind, cell]) => {
    const next = apply(state, { type: "build", kind, cell });

    if (!next) throw new Error(`cannot build ${kind}`);

    return next;
  }, empty);

describe("the effect of a building", () => {
  it.each(["spikes", "tar"] as const)("is only the own tile for %s", (kind) => {
    expect(effectOf(withBuilt([kind, ROW + 5]), ROW + 5)?.tiles).toEqual([ROW + 5]);
  });

  it("is the floor in reach for everything that shoots or fights", () => {
    const tiles = (kind: Building, cell: number) => effectOf(withBuilt([kind, cell]), cell)?.tiles;
    const floor = (...columns: number[]) => columns.map((column) => ROW + column);

    expect(tiles("crossbow", ABOVE + 5)).toEqual(floor(3, 4, 5, 6, 7));
    expect(tiles("goblin", ROW + 5)).toEqual(floor(4, 6));
    expect(tiles("imp", ROW + 5)).toEqual(floor(3, 4, 6, 7));
    // Heroes never stand on the throne, but on the treasure.
    expect(tiles("orc", END - 2)).toEqual([END - 3, END - 1]);
  });

  it("is the way to a gold chest, if there is one", () => {
    const state = withBuilt(["decoy", ROW + 3]);
    const cutOff = { ...state, grounds: state.grounds.with(ROW + 2, "rock" as const) };

    expect(effectOf(state, ROW + 3)?.tiles).toEqual([ROW + 1, ROW + 2, ROW + 3]);
    expect(effectOf(state, ROW + 3)?.text).toContain("30 health");
    expect(effectOf(cutOff, ROW + 3)).toMatchObject({ tiles: [] });
    expect(effectOf(cutOff, ROW + 3)?.text).toContain("lures nobody");
  });

  it("joins rooms and the minions they help, from both sides", () => {
    const state = withBuilt(
      ["arena", ABOVE + 3],
      ["mine", ABOVE + 4],
      ["goblin", ROW + 5],
      ["orc", ROW + 6],
    );

    // The entrance is in reach, but nobody can be placed there.
    expect(effectOf(state, ABOVE + 2)).toBeNull();
    expect(effectOf(state, ABOVE + 3)).toMatchObject({
      tiles: [1, 2, 3, 4, 5].map((column) => ROW + column),
      partners: [ROW + 5],
    });
    expect(effectOf(state, ROW + 5)).toMatchObject({ partners: [ABOVE + 3] });
    expect(effectOf(state, ROW + 5)?.text).toContain("2 damage per step");
    expect(effectOf(state, ROW + 5)?.text).toContain("Helped by: Arena.");
    expect(effectOf(state, ROW + 6)?.partners).toEqual([]);
  });

  it("keeps the entrance out of a room's tiles", () => {
    const state = withBuilt(["kitchen", ABOVE + 1]);

    expect(effectOf(state, ABOVE + 1)?.tiles).toEqual([ROW + 1, ROW + 2, ROW + 3]);
  });

  it("tells what a wizard throws, what a necromancer raises, and how long a room rests", () => {
    const state = withBuilt(
      ["wizard", ROW + 5],
      ["necromancer", ROW + 6],
      ["arena", ABOVE + 5],
      ["crypt", ABOVE + 6],
    );
    const resting = {
      ...state,
      built: state.built.map((item) => (item?.kind === "crypt" ? { ...item, readyAt: 4 } : item)),
    };

    expect(effectOf(state, ROW + 5)?.text).toContain("plasma (6 to all on a tile)");
    expect(effectOf(state, ROW + 6)?.text).toContain("up to 3 at a time");
    // It does not fight, so the arena is no help.
    expect(effectOf(state, ROW + 6)?.partners).toEqual([ABOVE + 6]);
    expect(effectOf(state, ABOVE + 5)?.partners).toEqual([ROW + 5]);
    expect(effectOf(state, ABOVE + 6)?.text).toContain("Ready.");
    expect(effectOf(resting, ABOVE + 6)?.text).toContain("Rests 4 more steps.");
  });

  it("is no tile for a mine, which says so", () => {
    const effect = effectOf(withBuilt(["mine", ABOVE + 5]), ABOVE + 5);

    expect(effect?.tiles).toEqual([]);
    expect(effect?.text).toContain("affects no tiles");
  });
});
