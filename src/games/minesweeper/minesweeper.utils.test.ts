import { seededRandom } from "@/test/random.utils";
import {
  apply,
  create,
  FIELD_IDS,
  FIELDS,
  type MinesweeperState,
  minesAround,
  minesLeft,
  outcome,
  start,
} from "./minesweeper.utils";
import { lookOf } from "./minesweeper-board.component";

const dig = (state: MinesweeperState, cell: number) =>
  apply(state, { type: "dig", cell }) as MinesweeperState;
const flag = (state: MinesweeperState, cell: number) =>
  apply(state, { type: "flag", cell }) as MinesweeperState;

describe("Minesweeper", () => {
  it.each(FIELD_IDS)("lays all mines of the %s field away from the first tap", (field) => {
    for (let seed = 1; seed < 50; seed++) {
      const state = dig(start(create(field, seededRandom(seed))), seed);

      expect(state.mines?.filter(Boolean)).toHaveLength(FIELDS[field].mines);
      expect(minesAround(state, seed)).toBe(0);
      expect(state.exploded).toBe(false);
      expect(state.open.filter(Boolean).length).toBeGreaterThan(1);
    }
  });

  it("loses on a mine and shows all of them", () => {
    const state = dig(start(create("small", seededRandom(2))), 0);
    const [mine = 0, hidden = 0] = state.mines?.flatMap((m, cell) => (m ? [cell] : [])) ?? [];
    const lost = dig(state, mine);

    expect(outcome(lost)).toBe("lost");
    expect(lookOf(lost, true, mine)).toBe("exploded");
    expect(lookOf(lost, true, hidden)).toBe("mine");
    expect(lookOf(state, false, hidden)).toBe("closed");
  });

  it("protects flagged cells and counts them", () => {
    const state = flag(start(create("small", seededRandom(3))), 5);

    expect(apply(state, { type: "dig", cell: 5 })).toBeNull();
    expect(minesLeft(state)).toBe(9);
    expect(lookOf(state, false, 5)).toBe("flag");
    expect(flag(state, 5).flags[5]).toBe(false);
  });

  it("opens around a number once its flags are set", () => {
    let state = dig(start(create("small", seededRandom(4))), 40);
    const cell = state.open.findIndex((open, i) => {
      const mines = minesAround(state, i);

      return open && mines > 0;
    });
    expect(apply(state, { type: "dig", cell })).toBeNull();

    for (const [i, mine] of (state.mines ?? []).entries()) if (mine) state = flag(state, i);

    const next = apply(state, { type: "dig", cell });
    // Either there was something left to open, or everything around was open already.
    expect(
      next === null || next.open.filter(Boolean).length > state.open.filter(Boolean).length,
    ).toBe(true);
    expect(next?.exploded ?? false).toBe(false);
  });
});
