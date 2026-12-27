import { apply, isPuzzle, type MemoryState, start } from "./memory.utils";

const deck = [0, 1, 0, 1, 2, 3, 2, 3, 4, 5, 4, 5];
const play = (...cards: number[]) =>
  cards.reduce((state, card) => apply(state, card) as MemoryState, start({ deck }));

describe("Memory", () => {
  it("keeps a wrong pair open until the next tap", () => {
    expect(play(0, 1)).toMatchObject({ open: [0, 1], found: [], turns: 1 });
    expect(play(0, 1, 2)).toMatchObject({ open: [2], turns: 1 });
    expect(play(0, 1, 0)).toMatchObject({ open: [0] });
  });

  it("finds pairs", () => {
    expect(play(0, 2)).toMatchObject({ open: [], found: [0, 2], turns: 1 });
    expect(apply(play(0, 2), 0)).toBeNull();
    expect(apply(play(0), 0)).toBeNull();
    expect(apply(play(), 12)).toBeNull();
  });

  it("rejects decks with incomplete pairs", () => {
    expect(isPuzzle({ deck })).toBe(true);
    expect(isPuzzle({ deck: [...deck.slice(0, 11), 6] })).toBe(false);
    expect(isPuzzle({ deck: deck.slice(0, 10) })).toBe(false);
  });
});
