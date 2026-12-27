import { CLASSIC } from "@/test/dungeon.utils";
import { range } from "@/utils/grid.utils";
import {
  BOLTS,
  BUILDINGS,
  type Building,
  COSTS,
  MAP,
  MASTERS,
  type Master,
  TILES,
  TRAPS,
} from "./dungeon.constants";
import type { DungeonAction, DungeonPuzzle, DungeonState } from "./dungeon.types";
import { apply, beforeLastWave, outcome, start } from "./dungeon.utils";
import { basePriceOf, boltsPerWave, canClose, priceOf } from "./dungeon-economy.utils";
import { isRunning } from "./dungeon-raid.utils";
import { isInRock } from "./dungeon-rooms.utils";

/** Row 3 is a straight corridor to the treasure and the throne at its end. */
const ROW = 3 * MAP.cols;
const ABOVE = ROW - MAP.cols;
const puzzle: DungeonPuzzle = {
  ...CLASSIC,
  level: "hard",
  grounds: range(TILES).map((cell) => (cell >= ROW && cell < ROW + MAP.cols ? "floor" : "rock")),
  entrance: ROW,
  treasure: ROW + MAP.cols - 2,
  throne: ROW + MAP.cols - 1,
  seed: 7,
};
const OPEN: DungeonAction = { type: "open" };
const CLOSE: DungeonAction = { type: "close" };
const STEP: DungeonAction = { type: "step" };
const FINISH: DungeonAction = { type: "finish" };
const rich = (change: Partial<DungeonState> = {}): DungeonState => ({
  ...start(puzzle),
  gold: 500,
  ...change,
});
const play = (state: DungeonState, ...actions: DungeonAction[]) =>
  actions.reduce((now, action) => {
    const next = apply(now, action);

    if (!next) throw new Error(`illegal: ${JSON.stringify(action)}`);

    return next;
  }, state);
const build = (kind: Building, cell: number): DungeonAction => ({ type: "build", kind, cell });
const wizards = (count: number) => range(count).map((i) => build("wizard", ROW + 1 + i));

describe("the price of wizards", () => {
  it("grows with every further one", () => {
    const prices = range(6).map((count) => priceOf(play(rich(), ...wizards(count)), "wizard"));

    expect(prices).toEqual([10, 13, 19, 30, 50, 70]);
    expect(play(rich(), ...wizards(5)).gold).toBe(500 - 122);
  });

  it("counts the fallen, falls when one is removed, and does not change improving", () => {
    const state = play(rich(), ...wizards(3));
    const fallen = state.built.map((item) => (item ? { ...item, health: 0 } : item));

    expect(priceOf({ ...state, built: fallen }, "wizard")).toBe(30);
    expect(priceOf(play(state, { type: "remove", cell: ROW + 1 }), "wizard")).toBe(19);
    expect(play(state, { type: "improve", cell: ROW + 1 }).gold).toBe(state.gold - COSTS.wizard);
    expect(priceOf(state, "orc")).toBe(COSTS.orc);
  });
});

describe("the masters", () => {
  it("change the prices of undead and traps", () => {
    expect(BUILDINGS.map((kind) => basePriceOf("classic", kind))).toEqual(
      BUILDINGS.map((kind) => COSTS[kind]),
    );
    expect(basePriceOf("necromancer", "necromancer")).toBe(8);
    expect(basePriceOf("necromancer", "crypt")).toBe(6);
    expect(basePriceOf("warlord", "orc")).toBe(COSTS.orc);

    for (const kind of TRAPS) {
      expect(basePriceOf("warlord", kind)).toBe(Math.ceil(COSTS[kind] * 1.25));
    }
  });

  it.each(MASTERS)("never gain gold by removing and rebuilding: %s", (master: Master) => {
    for (const kind of BUILDINGS) {
      const cell = isInRock(kind) ? ABOVE + 3 : ROW + 3;
      const before = rich({ master });
      const once = play(before, build(kind, cell), { type: "remove", cell });

      expect(once.gold).toBeLessThan(before.gold);
      expect(play(once, build(kind, cell)).gold).toBeLessThan(play(before, build(kind, cell)).gold);
    }

    const three = play(rich({ master }), ...wizards(3));
    const again = play(three, { type: "remove", cell: ROW + 1 }, build("wizard", ROW + 1));

    expect(again.gold).toBeLessThan(three.gold);
  });

  it("give no lightning to the necromancer but what scrolls bring", () => {
    expect(start({ ...puzzle, master: "necromancer" }).bolts).toBe(0);
    expect(play(rich({ master: "necromancer" }), OPEN, STEP).bolts).toBe(0);
    expect(play(rich({ master: "necromancer", extraBolts: 1 }), OPEN, STEP).bolts).toBe(1);
    expect(boltsPerWave({ master: "warlord", extraBolts: 1 })).toBe(BOLTS.perWave + 1);
  });
});

it("pays for the next building with a voucher, only once", () => {
  const state = play(rich({ hasVoucher: true }), build("wizard", ROW + 1));

  expect(state).toMatchObject({ gold: 500, hasVoucher: false });
  expect(priceOf(state, "wizard")).toBe(13);
  expect(play(state, { type: "remove", cell: ROW + 1 }).gold).toBe(500 + COSTS.wizard / 2);
});

describe("the gate on the hard level", () => {
  it("is locked during a wave only", () => {
    const wave = play(rich(), OPEN, STEP);

    expect(canClose(wave)).toBe(false);
    expect(apply(wave, CLOSE)).toBeNull();
    expect(play(rich(), OPEN, CLOSE).isGateOpen).toBe(false);
    expect(play({ ...wave, isWave: false, heroes: [], pause: 3 }, CLOSE).isGateOpen).toBe(false);
    expect(apply({ ...wave, level: "normal" }, CLOSE)).toMatchObject({ isGateOpen: false });
  });

  it("is closed for another try, also when it was opened waves ago", () => {
    const plan = [2, 4, 6, 8].map((at) => build("spikes", ROW + at));
    const actions: DungeonAction[] = [...plan, OPEN];
    let state = play(start(puzzle), ...actions);

    while (!outcome(state)) {
      // Single steps and skipped waves take turns, as when somebody plays.
      const action = state.beaten % 2 === 0 ? FINISH : STEP;
      actions.push(action);
      state = play(state, action);
    }

    const again = play(start(puzzle), ...beforeLastWave(actions, puzzle));

    expect(outcome(state)).toBe("lost");
    expect(state.beaten).toBeGreaterThan(1);
    expect(again).toMatchObject({ beaten: state.beaten, isWave: false, isGateOpen: false });
    expect(isRunning(again)).toBe(false);
  });
});
