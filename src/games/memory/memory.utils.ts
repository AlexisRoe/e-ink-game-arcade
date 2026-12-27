import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject } from "@/storage/guards.utils";
import { type GridSize, range } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** Number of different pictures. */
export const PICTURE_COUNT = 15;

/** Layout per number of cards. */
export const LAYOUTS: Readonly<Record<string, GridSize>> = {
  "12": { cols: 4, rows: 3 },
  "20": { cols: 5, rows: 4 },
  "30": { cols: 6, rows: 5 },
};

/** Shuffled cards. */
export interface MemoryPuzzle {
  /** Picture per card. */
  readonly deck: readonly number[];
}

/** Position of a round. */
export interface MemoryState extends MemoryPuzzle {
  /** Cards that belong to a found pair. */
  readonly found: readonly number[];
  /** Cards turned up now. Two of them do not match and stay until the next tap. */
  readonly open: readonly number[];
  /** Number of times two cards were turned up. */
  readonly turns: number;
}

/** Shuffles pairs of random pictures. */
export function create(cards: number, randomInt: RandomInt): MemoryPuzzle {
  const pictures = shuffle(range(PICTURE_COUNT), randomInt).slice(0, cards / 2);

  return { deck: shuffle([...pictures, ...pictures], randomInt) };
}

/** True for a stored deck of complete pairs. */
export function isPuzzle(value: unknown): value is MemoryPuzzle {
  if (!isObject(value) || !Array.isArray(value.deck)) return false;

  const { deck } = value;

  return (
    Object.hasOwn(LAYOUTS, String(deck.length)) &&
    deck.every(
      (picture) =>
        isInt(picture, 0, PICTURE_COUNT - 1) &&
        deck.filter((other) => other === picture).length === 2,
    )
  );
}

/** All cards face down. */
export const start = ({ deck }: MemoryPuzzle): MemoryState => ({
  deck,
  found: [],
  open: [],
  turns: 0,
});

/** Turns a card up. Two cards that do not match are turned down first. */
export function apply(state: MemoryState, card: number): MemoryState | null {
  const { deck, found, open, turns } = state;

  if (card >= deck.length || found.includes(card)) return null;

  const [first] = open;

  if (first === undefined || open.length === 2) return { ...state, open: [card] };

  if (first === card) return null;

  return deck[first] === deck[card]
    ? { deck, found: [...found, first, card], open: [], turns: turns + 1 }
    : { deck, found, open: [first, card], turns: turns + 1 };
}

/** Won when every pair is found. */
export const outcome = ({ deck, found }: MemoryState): Outcome | null =>
  found.length === deck.length ? "won" : null;
