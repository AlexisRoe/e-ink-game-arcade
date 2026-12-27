import { seededRandom } from "@/test/random.utils";
import {
  apply,
  type Clue,
  create,
  isPuzzle,
  outcome,
  SIZES,
  shownNote,
  solve,
  start,
  truth,
  type WhodunitState,
} from "./whodunit.utils";
import { clueText, truthText } from "./whodunit-names.utils";

/** Every way to give each suspect a different number. */
const orders = (rest: number[]): number[][] =>
  rest.length === 0
    ? [[]]
    : rest.flatMap((one) => orders(rest.filter((o) => o !== one)).map((tail) => [one, ...tail]));

/** Checks a clue against a whole solution, independent of the solver. */
function isTrue({ kind, a, b, c }: Clue, roomOf: number[], weaponOf: number[]): boolean {
  const roomOfWeapon = (weapon: number) => roomOf[weaponOf.indexOf(weapon)];

  return {
    in: roomOf[a] === b,
    "not-in": roomOf[a] !== b,
    had: weaponOf[a] === b,
    "not-had": weaponOf[a] !== b,
    lay: roomOfWeapon(a) === b,
    "not-lay": roomOfWeapon(a) !== b,
    "either-room": roomOf[a] === b || roomOf[a] === c,
    "either-weapon": weaponOf[a] === b || weaponOf[a] === c,
  }[kind];
}

describe("Whodunit", () => {
  it.each([3, 4])("makes cases with %i suspects and exactly one solution", (size) => {
    const all = orders([...Array(size).keys()]);

    for (let seed = 1; seed <= 25; seed++) {
      const puzzle = create(size, seededRandom(seed));
      const solutions = all.flatMap((rooms) =>
        all
          .filter((weapons) => puzzle.clues.every((clue) => isTrue(clue, rooms, weapons)))
          .map((weapons) => ({ rooms, weapons })),
      );

      expect(solutions).toEqual([{ rooms: puzzle.roomOf, weapons: puzzle.weaponOf }]);
    }
  });

  it.each(SIZES)("needs every clue of a case with %i suspects", (size) => {
    for (let seed = 1; seed <= 25; seed++) {
      const { clues } = create(size, seededRandom(seed));

      expect(solve(size, clues)).not.toBeNull();
      expect(clues.length).toBeLessThanOrEqual(12);

      for (const clue of clues) {
        expect(
          solve(
            size,
            clues.filter((other) => other !== clue),
          ),
        ).toBeNull();
      }
    }
  });

  it("is decided by one accusation", () => {
    const puzzle = create(3, seededRandom(1));
    const { suspect, weapon } = truth(puzzle);
    const accuse = (who: number, what: number) =>
      apply(start(puzzle), { type: "accuse", suspect: who, weapon: what }) as WhodunitState;

    expect(outcome(accuse(suspect, weapon))).toBe("won");
    expect(outcome(accuse((suspect + 1) % 3, weapon))).toBe("lost");
    expect(outcome(accuse(suspect, (weapon + 1) % 3))).toBe("lost");
    expect(apply(accuse(suspect, weapon), { type: "strike", clue: 0 })).toBeNull();
    expect(apply(start(puzzle), { type: "accuse", suspect: 3, weapon: 0 })).toBeNull();
    expect(truthText(puzzle)).toMatch(/^It was .+ with the .+$/);
  });

  it("strikes a clue out and back in", () => {
    const state = start(create(3, seededRandom(1)));
    const struck = apply(state, { type: "strike", clue: 1 }) as WhodunitState;

    expect(struck.struck).toEqual([1]);
    expect(apply(struck, { type: "strike", clue: 1 })?.struck).toEqual([]);
    expect(apply(state, { type: "strike", clue: 99 })).toBeNull();
  });

  it("marks the row and column of a certain box", () => {
    const notes = [null, "yes", null, "no", null, null, null, null, null] as const;

    expect(shownNote(notes, 3, 0, 1)).toBe("yes");
    expect(shownNote(notes, 3, 0, 0)).toBe("implied");
    expect(shownNote(notes, 3, 2, 1)).toBe("implied");
    expect(shownNote(notes, 3, 1, 0)).toBe("no");
    expect(shownNote(notes, 3, 1, 2)).toBeNull();
  });

  it("writes every clue as a sentence and rejects false cases", () => {
    const puzzle = create(4, seededRandom(2));

    for (const kind of ["in", "not-in", "had", "not-had", "lay", "not-lay"] as const) {
      expect(clueText(puzzle, { kind, a: 0, b: 1 })).toMatch(/^[A-Z].+\.$/);
    }

    expect(isPuzzle(puzzle)).toBe(true);
    expect(isPuzzle({ ...puzzle, roomOf: puzzle.roomOf.toReversed() })).toBe(false);
    expect(isPuzzle({ ...puzzle, clues: puzzle.clues.slice(1) })).toBe(false);
  });
});
