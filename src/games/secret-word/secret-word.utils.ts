import type { Outcome } from "@/arcade/game.types";
import { isObject } from "@/storage/guards.utils";
import type { RandomInt } from "@/utils/random.utils";
import { OTHER_WORDS, SECRET_WORDS } from "./secret-word-list.constants";

/** Letters of every word. */
export const WORD_LENGTH = 5;

/** Guesses of a round. */
export const GUESS_COUNT = 6;

/** A well-formed word; whether it exists is checked with the lists. */
const WORD_PATTERN = new RegExp(`^[a-z]{${WORD_LENGTH}}$`);

/** Every accepted guess. */
const KNOWN_WORDS: ReadonlySet<string> = new Set([...SECRET_WORDS, ...OTHER_WORDS]);

/** Hint for one letter: right place, elsewhere in the word, or not in it (again). */
export type Mark = "exact" | "present" | "absent";

/** Marks from the least to the most helpful. */
const MARK_ORDER: readonly Mark[] = ["absent", "present", "exact"];

/** The word to find. */
export interface SecretWordPuzzle {
  /** The secret word in lower case. */
  readonly word: string;
  /** Letters that were found must be used in every later guess. */
  readonly isStrict: boolean;
}

/** Position of a round. */
export interface SecretWordState extends SecretWordPuzzle {
  /** Guessed words in order. */
  readonly guesses: readonly string[];
}

/** Picks a secret word. */
export function create(isStrict: boolean, randomInt: RandomInt): SecretWordPuzzle {
  return { word: SECRET_WORDS[randomInt(SECRET_WORDS.length)] as string, isStrict };
}

/** True for a well-formed word, which is also the action of a guess. */
export const isWord = (value: unknown): value is string =>
  typeof value === "string" && WORD_PATTERN.test(value);

/** True for a stored puzzle. */
export function isPuzzle(value: unknown): value is SecretWordPuzzle {
  return isObject(value) && isWord(value.word) && typeof value.isStrict === "boolean";
}

/** No guess yet. */
export const start = ({ word, isStrict }: SecretWordPuzzle): SecretWordState => ({
  word,
  isStrict,
  guesses: [],
});

/** How often `letter` is in `letters`. */
const countOf = (letters: readonly string[], letter: string): number =>
  letters.filter((one) => one === letter).length;

/**
 * Hints for a guess. A letter is only marked as often as the secret word has it: first where
 * it is in the right place, then from left to right.
 */
export function rate(word: string, guess: string): Mark[] {
  const letters = [...guess];
  const left = [...word].filter((letter, place) => letter !== letters[place]);

  return letters.map((letter, place) => {
    if (letter === word[place]) return "exact";

    const found = left.indexOf(letter);

    if (found < 0) return "absent";

    left.splice(found, 1);

    return "present";
  });
}

/** The best hint so far for every letter that was guessed. */
export function letterMarks({ word, guesses }: SecretWordState): ReadonlyMap<string, Mark> {
  const best = new Map<string, Mark>();

  for (const guess of guesses) {
    for (const [place, mark] of rate(word, guess).entries()) {
      const letter = guess[place] as string;
      const known = best.get(letter);

      if (!known || MARK_ORDER.indexOf(mark) > MARK_ORDER.indexOf(known)) best.set(letter, mark);
    }
  }

  return best;
}

/** The first found letter that `guess` does not use, as a sentence; null when it uses all. */
function missedLetter({ word, guesses }: SecretWordState, guess: string): string | null {
  for (const earlier of guesses) {
    const marks = rate(word, earlier);
    const letters = [...earlier];
    const moved = letters.findIndex(
      (letter, place) => marks[place] === "exact" && guess[place] !== letter,
    );

    if (moved >= 0) return `Letter ${moved + 1} must be ${letters[moved]?.toUpperCase()}.`;

    const found = letters.filter((_, place) => marks[place] !== "absent");
    const missing = found.find((letter) => countOf([...guess], letter) < countOf(found, letter));

    if (missing) {
      const count = countOf(found, missing);

      return `Use the ${missing.toUpperCase()}${count > 1 ? ` ${count} times` : ""}.`;
    }
  }

  return null;
}

/** Why `guess` cannot be played, or null when it can. */
export function refusal(state: SecretWordState, guess: string): string | null {
  if (!KNOWN_WORDS.has(guess)) return `${guess.toUpperCase()} is not in the word list.`;

  if (state.guesses.includes(guess)) return `You already tried ${guess.toUpperCase()}.`;

  return state.isStrict ? missedLetter(state, guess) : null;
}

/** Won with the secret word, lost when all guesses are used up. */
export function outcome({ word, guesses }: SecretWordState): Outcome | null {
  if (guesses.at(-1) === word) return "won";

  return guesses.length >= GUESS_COUNT ? "lost" : null;
}

/** Guesses a word. */
export function apply(state: SecretWordState, guess: string): SecretWordState | null {
  // The secret word itself is always accepted, also if it is no longer in the lists.
  const isRefused = guess !== state.word && refusal(state, guess) !== null;

  return outcome(state) || isRefused ? null : { ...state, guesses: [...state.guesses, guess] };
}
