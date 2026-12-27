import { seededRandom } from "@/test/random.utils";
import {
  apply,
  create,
  GUESS_COUNT,
  isWord,
  letterMarks,
  outcome,
  rate,
  refusal,
  type SecretWordState,
  start,
} from "./secret-word.utils";
import { OTHER_WORDS, SECRET_WORDS } from "./secret-word-list.constants";

const played = (word: string, guesses: readonly string[], isStrict = false) =>
  guesses.reduce(
    (state, guess) => apply(state, guess) as SecretWordState,
    start({ word, isStrict }),
  );

/** Marks as one letter each: Exact, Present, Absent. */
const short = (word: string, guess: string) =>
  rate(word, guess)
    .map((mark) => mark[0])
    .join("");

describe("Secret Word", () => {
  it("has well-formed words, none of them twice", () => {
    const words = [...SECRET_WORDS, ...OTHER_WORDS];

    expect(words.filter((word) => !isWord(word))).toEqual([]);
    expect(new Set(words).size).toBe(words.length);
  });

  it("picks different words", () => {
    const random = seededRandom(1);
    const words = Array.from({ length: 20 }, () => create(false, random).word);

    expect(new Set(words).size).toBeGreaterThan(10);
  });

  it.each([
    ["apple", "apple", "eeeee"],
    ["apple", "paper", "ppepa"],
    ["crane", "moist", "aaaaa"],
    ["crane", "eerie", "aapae"],
    ["robot", "floor", "aapep"],
    ["lemon", "level", "eeaaa"],
  ])("rates for %s the guess %s as %s", (word, guess, marks) => {
    expect(short(word, guess)).toBe(marks);
  });

  it("keeps the best hint of every letter", () => {
    const marks = letterMarks(played("apple", ["paper", "ample"]));

    expect(marks.get("p")).toBe("exact");
    expect(marks.get("a")).toBe("exact");
    expect(marks.get("r")).toBe("absent");
    expect(marks.has("z")).toBe(false);
  });

  it("only accepts new words that exist", () => {
    const state = played("crane", ["moist"]);

    expect(refusal(state, "abcde")).toBe("ABCDE is not in the word list.");
    expect(refusal(state, "moist")).toBe("You already tried MOIST.");
    expect(apply(state, "abcde")).toBeNull();
    expect(apply(state, "moist")).toBeNull();
    expect(refusal(state, "bread")).toBeNull();
  });

  it("asks for found letters only when it is strict", () => {
    expect(refusal(played("crane", ["crowd"]), "moist")).toBeNull();
    expect(refusal(played("crane", ["crowd"], true), "moist")).toBe("Letter 1 must be C.");
    expect(refusal(played("crane", ["eager"], true), "moist")).toBe("Use the E.");
    expect(refusal(played("apple", ["paper"], true), "maple")).toBe("Use the P 2 times.");
    expect(refusal(played("crane", ["crowd"], true), "crane")).toBeNull();
  });

  it("is won with the word, also with the last guess", () => {
    const misses = SECRET_WORDS.filter((word) => word !== "crane").slice(0, GUESS_COUNT - 1);

    expect(outcome(played("crane", misses))).toBeNull();
    expect(outcome(played("crane", [...misses, "crane"]))).toBe("won");
  });

  it("is lost after the last guess", () => {
    const misses = SECRET_WORDS.filter((word) => word !== "crane").slice(0, GUESS_COUNT);
    const end = played("crane", misses);

    expect(outcome(end)).toBe("lost");
    expect(apply(end, "crane")).toBeNull();
  });

  it("still accepts a stored secret word that left the lists", () => {
    expect(outcome(played("zzzzz", ["zzzzz"]))).toBe("won");
  });
});
