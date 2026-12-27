import { seededRandom } from "@/test/random.utils";
import target from "./target.game";
import {
  apply,
  calculate,
  create,
  isPuzzle,
  LEVELS,
  type Level,
  outcome,
  refusal,
  type Step,
  score,
  shortestWay,
  start,
  TARGETS,
  type TargetPuzzle,
  type TargetState,
} from "./target.utils";

/** Five times the same small target. */
const puzzle = (mustUseAll = false): TargetPuzzle => ({
  mustUseAll,
  tasks: Array.from({ length: TARGETS }, () => ({
    target: 44,
    tiles: [4, 6, 9, 2],
    solution: [
      { a: 2, operator: "+", b: 3 },
      { a: 3, operator: "×", b: 0 },
    ] as Step[],
  })),
});
const play = (state: TargetState, ...steps: Step[]) =>
  steps.reduce((now, step) => apply(now, { type: "combine", ...step }) as TargetState, state);
const ADD: Step = { a: 2, operator: "+", b: 3 };
const MULTIPLY: Step = { a: 3, operator: "×", b: 0 };

describe("Target", () => {
  it.each(
    (Object.keys(LEVELS) as Level[]).flatMap((level) => [
      [level, false] as const,
      [level, true] as const,
    ]),
  )("makes %s rounds that can be solved (all numbers: %s)", (level, mustUseAll) => {
    for (let seed = 1; seed <= 8; seed++) {
      const made = create(level, mustUseAll, seededRandom(seed));
      const [low, high] = LEVELS[level].range;
      expect(isPuzzle(made)).toBe(true);

      for (const { target, tiles, solution } of made.tasks) {
        expect(target).toBeGreaterThanOrEqual(low);
        expect(target).toBeLessThanOrEqual(high);
        expect(solution).toHaveLength(mustUseAll ? tiles.length - 1 : LEVELS[level].steps);
      }

      const end = made.tasks.reduce((state, task) => play(state, ...task.solution), start(made));
      expect(outcome(end)).toBe("won");
      expect(score(end)).toBe(100);
    }
  });

  it("only allows whole numbers above zero, and says why", () => {
    expect(calculate(7, "÷", 2)).toBeNull();
    expect(calculate(3, "−", 3)).toBeNull();
    expect(calculate(12, "÷", 3)).toBe(4);
    expect(refusal(7, "÷", 2)).toBe("7 ÷ 2 is not a whole number.");
    expect(refusal(3, "−", 3)).toBe("3 − 3 is not above zero.");
    expect(refusal(999, "×", 999)).toBe("999 × 999 is too large.");
  });

  it("goes on with the next target when one is reached", () => {
    const first = play(start(puzzle()), ADD);
    expect(first.tiles).toEqual([4, 6, null, 11]);
    expect(first.log).toEqual(["9 + 2 = 11"]);

    const next = play(first, MULTIPLY);
    expect(next.reached).toBe(1);
    expect(next.tiles).toEqual([4, 6, 9, 2]);
    expect(next.before).toBe("11 × 4 = 44");
  });

  it("waits for the last number when all must be used", () => {
    expect(play(start(puzzle(true)), ADD, MULTIPLY).reached).toBe(0);
    expect(isPuzzle(puzzle(true))).toBe(false);
    expect(isPuzzle(puzzle())).toBe(true);
  });

  it("puts the tiles back", () => {
    const state = play(start(puzzle()), ADD);

    expect(apply(state, { type: "reset" })?.tiles).toEqual([4, 6, 9, 2]);
    expect(apply(start(puzzle()), { type: "reset" })).toBeNull();
    expect(apply(state, { type: "combine", a: 2, operator: "+", b: 0 })).toBeNull();
    expect(apply(state, { type: "combine", a: 0, operator: "+", b: 0 })).toBeNull();
  });

  it("hints at the next step from any position, or says that there is none", () => {
    const first = apply(start(puzzle()), { type: "hint" }) as TargetState;
    expect(first.hint).toBe("Try 9 + 2.");
    expect(score(first)).toBe(90);
    expect(target.canUndo?.(first)).toBe(false);
    expect(target.canUndo?.(play(first, ADD))).toBe(true);
    expect(apply(first, { type: "hint" })).toBeNull();

    const second = apply(play(first, ADD), { type: "hint" }) as TargetState;
    expect(second.hint).toBe("Try 4 × 11.");

    const lost = play(
      start(puzzle()),
      { a: 0, operator: "×", b: 1 },
      { a: 1, operator: "×", b: 2 },
    );
    expect(apply(lost, { type: "hint" })?.hint).toMatch(/^There is no way/);
  });

  it("finds the shortest way", () => {
    expect(shortestWay([4, 6, 9, 2], 24, false)).toHaveLength(1);
    expect(shortestWay([1, 1], 5, false)).toBeNull();
  });
});
