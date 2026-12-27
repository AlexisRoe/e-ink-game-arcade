import { seededRandom } from "@/test/random.utils";
import { range } from "@/utils/grid.utils";
import {
  apply,
  HEARTS,
  healthOf,
  isPuzzle,
  LAND,
  LEVELS,
  type Level,
  outcome,
  type SiegeAction,
  type SiegePuzzle,
  type SiegeState,
  score,
  start,
} from "./siege.utils";
import { autoPlay, create } from "./siege-create.utils";

/** A straight road through the middle, and a tile right above it. */
const puzzle: SiegePuzzle = { level: "easy", road: range(LAND.cols).map((x) => 3 * LAND.cols + x) };
const ABOVE = 2 * LAND.cols + 3;
const play = (state: SiegeState, ...actions: SiegeAction[]) =>
  actions.reduce((now, action) => {
    const next = apply(now, action);

    if (!next) throw new Error(`illegal: ${action.type}`);

    return next;
  }, state);

describe("Siege", () => {
  it.each(Object.keys(LEVELS) as Level[])(
    "lays %s roads on which the castle can be held",
    (level) => {
      for (let seed = 1; seed <= 30; seed++) {
        const land = create(level, seededRandom(seed));

        expect(isPuzzle(land)).toBe(true);
        expect(new Set(land.road).size).toBe(land.road.length);
        expect(outcome(autoPlay(land).end)).toBe("won");
      }
    },
  );

  it("is lost without towers", () => {
    const end = play(
      start(puzzle),
      { type: "horn" },
      { type: "finish" },
      { type: "horn" },
      { type: "finish" },
    );

    expect(outcome(end)).toBe("lost");
    expect(score(end)).toBe(0);
  });

  it("walks one tile per step and lets the next enemy in", () => {
    const state = play(start(puzzle), { type: "horn" }, { type: "step" }, { type: "step" });

    expect(state.enemies.map(({ at }) => at)).toEqual([1, 0]);
  });

  it("plays the rest of a wave exactly like its single steps", () => {
    const fight = play(
      start(puzzle),
      { type: "build", cell: ABOVE, kind: "archers" },
      { type: "horn" },
    );
    let stepped = fight;

    while (stepped.isFighting) stepped = play(stepped, { type: "step" });

    expect(play(fight, { type: "finish" })).toEqual(stepped);
  });

  it("aims at the first enemy, but catapults hit all", () => {
    const healthAfter = (kind: "archers" | "catapult") =>
      play(
        start(puzzle),
        { type: "build", cell: 2 * LAND.cols, kind },
        { type: "horn" },
        { type: "step" },
        { type: "step" },
      ).enemies.map(({ health }) => health);
    const full = healthOf("soldier", "easy");

    expect(healthAfter("archers")).toEqual([full - 2, full]);
    expect(healthAfter("catapult")).toEqual([full - 2, full - 1]);
  });

  it("builds only on free land, with enough gold and between the waves", () => {
    const state = start(puzzle);
    const built = play(state, { type: "build", cell: ABOVE, kind: "archers" });

    expect(apply(state, { type: "build", cell: 30, kind: "archers" })).toBeNull();
    expect(apply(built, { type: "build", cell: ABOVE, kind: "archers" })).toBeNull();
    expect(apply(built, { type: "build", cell: 0, kind: "ballista" })).toBeNull();
    expect(apply(state, { type: "upgrade", cell: ABOVE })).toBeNull();
    expect(apply(state, { type: "step" })).toBeNull();

    const improved = play(
      built,
      { type: "upgrade", cell: ABOVE },
      { type: "upgrade", cell: ABOVE },
    );
    expect(improved.gold).toBe(0);
    expect(improved.towers[ABOVE]?.level).toBe(3);
    expect(apply({ ...improved, gold: 99 }, { type: "upgrade", cell: ABOVE })).toBeNull();
    expect(apply(play(built, { type: "horn" }), { type: "upgrade", cell: ABOVE })).toBeNull();
    expect(state.hearts).toBe(HEARTS);
  });

  it("rejects stored roads with gaps", () => {
    expect(isPuzzle({ level: "easy", road: [...range(10), 25] })).toBe(false);
    expect(isPuzzle({ level: "x", road: range(11) })).toBe(false);
  });
});
