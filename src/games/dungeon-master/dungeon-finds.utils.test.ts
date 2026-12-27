import { describe, expect, it } from "vitest";
import { replay } from "@/stores/saved-game.utils";
import { CLASSIC } from "@/test/dungeon.utils";
import { seededRandom } from "@/test/random.utils";
import { range } from "@/utils/grid.utils";
import { FINDS, type FindKind, type MASTERS, SHAPES, TILES } from "./dungeon.constants";
import type { DungeonAction, DungeonPuzzle, DungeonState } from "./dungeon.types";
import { apply, isPuzzle, start } from "./dungeon.utils";
import { create } from "./dungeon-create.utils";
import { diggingTo } from "./dungeon-finds.utils";
import game from "./dungeon-master.game";

/** A straight corridor in the top row, with finds in the two rows below its first tiles. */
const puzzle = (...kinds: FindKind[]): DungeonPuzzle => ({
  ...CLASSIC,
  level: "easy",
  grounds: range(TILES).map((cell) => (cell < 14 ? "floor" : "rock")),
  entrance: 0,
  treasure: 12,
  throne: 13,
  seed: 1,
  finds: kinds.map((kind, i) => ({ cell: 14 + i, kind })),
});

/** Digs the tiles in which the finds are. */
const digs = (count: number): DungeonAction[] =>
  range(count).map((i) => ({ type: "dig", cell: 14 + i }));

/** Plays actions that must all be legal. */
const play = (from: DungeonPuzzle, actions: readonly DungeonAction[]): DungeonState =>
  actions.reduce((state, action) => {
    const next = apply(state, action);

    if (!next) throw new Error(`Illegal: ${JSON.stringify(action)}`);

    return next;
  }, start(from));

describe("the finds of a mountain", () => {
  it.each(SHAPES)("are one of each kind, deep in plain rock: %s", (shape) => {
    for (const seed of range(5)) {
      const made = create({ level: "easy", shape }, seededRandom(seed));
      const digging = diggingTo(made.grounds);

      expect(isPuzzle(made)).toBe(true);
      expect(made.finds.map(({ kind }) => kind).toSorted()).toEqual(["scroll", "trap", "voucher"]);

      for (const { cell } of made.finds) {
        expect(made.grounds[cell]).toBe("rock");
        expect(digging[cell]).toBeGreaterThanOrEqual(FINDS.distance);
        expect(digging[cell]).toBeLessThan(TILES);
      }
    }
  });

  it("have a second voucher instead of a scroll for a master without lightning", () => {
    const kindsOf = (master: (typeof MASTERS)[number]) =>
      create({ level: "easy", master }, seededRandom(1))
        .finds.map(({ kind }) => kind)
        .toSorted();

    expect(kindsOf("necromancer")).toEqual(["trap", "voucher", "voucher"]);
    expect(kindsOf("warlord")).toEqual(["scroll", "trap", "voucher"]);
  });
});

describe("digging up a find", () => {
  it("sets a trap of the second level, once", () => {
    const state = play(puzzle("trap"), digs(1));

    expect(state.built[14]).toMatchObject({ kind: "spikes", level: 2 });
    expect(state.finds).toEqual([]);

    const again = play(puzzle("trap"), [
      ...digs(1),
      { type: "remove", cell: 14 },
      { type: "fill", cell: 14 },
      ...digs(1),
    ]);

    expect(again.built[14]).toBeNull();
  });

  it("gives one more lightning now and in every wave", () => {
    const before = start(puzzle("scroll"));
    const state = play(puzzle("scroll"), digs(1));

    expect(state.bolts).toBe(before.bolts + 1);
    expect(state.extraBolts).toBe(1);

    const inWave = play(puzzle("scroll"), [...digs(1), { type: "open" }, { type: "step" }]);

    expect(inWave.bolts).toBe(before.bolts + 1);
  });

  it("pays for the next building, and gold for a voucher too many", () => {
    const { gold } = start(puzzle());
    const one = play(puzzle("voucher"), digs(1));

    expect(one).toMatchObject({ hasVoucher: true, gold: gold - 1 });

    const built = apply(one, { type: "build", cell: 1, kind: "orc" });

    expect(built).toMatchObject({ hasVoucher: false, gold: gold - 1 });

    const two = play(puzzle("voucher", "voucher"), digs(2));

    expect(two).toMatchObject({ hasVoucher: true, gold: gold - 2 + FINDS.spareVoucher });
  });

  it("is taken back by undo, which plays the round again without the last action", () => {
    const from = puzzle("trap", "scroll", "voucher");
    const all = play(from, digs(3));

    expect(all.finds).toEqual([]);
    expect(game.canUndo?.(all)).toBe(true);
    expect(replay(game, from, digs(2))).toMatchObject({ hasVoucher: false, extraBolts: 1 });
    expect(replay(game, from, digs(1))).toMatchObject({ extraBolts: 0 });
    expect(replay(game, from, [])).toEqual(start(from));
  });
});
