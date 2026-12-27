import { CLASSIC } from "@/test/dungeon.utils";
import { seededRandom } from "@/test/random.utils";
import { range } from "@/utils/grid.utils";
import { BUILDINGS, FINDS, MAP, RULES, TILES } from "./dungeon.constants";
import type { DungeonAction, DungeonPuzzle, DungeonState } from "./dungeon.types";
import { apply, isAction, isPuzzle, outcome, start } from "./dungeon.utils";
import { autoPlay, create } from "./dungeon-create.utils";
import { effectOf } from "./dungeon-effect.utils";
import game from "./dungeon-master.game";
import { FIELDS } from "./dungeon-options.constants";
import { isInRock } from "./dungeon-rooms.utils";
import { waveOf } from "./dungeon-waves.utils";

const ROW = 3 * MAP.cols;
const puzzle: DungeonPuzzle = {
  ...CLASSIC,
  level: "easy",
  grounds: range(TILES).map((cell) => (cell >= ROW && cell < ROW + MAP.cols ? "floor" : "rock")),
  entrance: ROW,
  treasure: ROW + MAP.cols - 2,
  throne: ROW + MAP.cols - 1,
  seed: 7,
};

describe("a stored mountain", () => {
  it("is dropped with other rules or unknown choices", () => {
    const { rules, ...old } = puzzle;

    expect(isPuzzle(puzzle)).toBe(true);
    expect(isPuzzle(old)).toBe(false);

    for (const change of [
      { rules: rules - 1 },
      { rules: RULES + 1 },
      { length: "9" },
      { shape: "maze" },
      { master: "nobody" },
      { scenario: "unknown" },
    ]) {
      expect(isPuzzle({ ...puzzle, ...change })).toBe(false);
    }
  });

  it("may have a few finds in plain rock", () => {
    const finds = range(FINDS.count + 1).map((cell) => ({ cell, kind: "trap" }));

    expect(isPuzzle({ ...puzzle, finds: finds.slice(1) })).toBe(true);
    expect(isPuzzle({ ...puzzle, finds })).toBe(false);
    expect(isPuzzle({ ...puzzle, finds: [finds[0], finds[0]] })).toBe(false);
    expect(isPuzzle({ ...puzzle, finds: [{ cell: ROW, kind: "trap" }] })).toBe(false);
    expect(isPuzzle({ ...puzzle, finds: [{ cell: 0, kind: "gold" }] })).toBe(false);
  });
});

describe("the waves of a round", () => {
  it("can be asked for in any order, and end with the round", () => {
    const forward = range(12).map((index) => waveOf(puzzle, index));
    const backward = range(12).map((index) => waveOf(puzzle, 11 - index));

    expect(backward.toReversed()).toEqual(forward);
    expect(waveOf(puzzle, 12)).toEqual([]);
    expect(waveOf({ ...puzzle, length: "endless" }, 30)).not.toEqual([]);
  });

  it("are as many as were chosen", () => {
    const short = create({ level: "easy", length: "8" }, seededRandom(1));
    const endless = create({ level: "easy", length: "endless" }, seededRandom(1));

    expect(autoPlay(short).end.beaten).toBe(8);
    expect(outcome(autoPlay(short).end)).toBe("won");
    expect(outcome(autoPlay(endless).end)).toBeNull();
    expect(game.figures(autoPlay(endless).end)[0]?.value).toBe("13");
  });
});

describe("the settings", () => {
  const choicesOf = (id: string) =>
    FIELDS.find((field) => field.id === id)?.choices.map(({ value }) => value) ?? [];
  const setups = choicesOf("length").flatMap((length) =>
    choicesOf("master").flatMap((master) =>
      choicesOf("shape").map((shape) => ({ level: "normal", length, master, shape })),
    ),
  );

  it("start with a choice that exists", () => {
    expect(
      FIELDS.every(({ choices, initial }) => choices.some(({ value }) => value === initial)),
    ).toBe(true);
  });

  it.each(setups)("make a valid round: $length, $master, $shape", (setup) => {
    const made = game.create(setup, seededRandom(5), 1);

    expect(made).toMatchObject(setup);
    expect(game.isPuzzle(JSON.parse(JSON.stringify(made)))).toBe(true);
  });
});

it("can place, describe and remove every building", () => {
  const rich: DungeonState = { ...start(puzzle), gold: 500 };

  for (const kind of BUILDINGS) {
    const cell = isInRock(kind) ? ROW + MAP.cols + 5 : ROW + 5;
    const built = apply(rich, { type: "build", kind, cell }) as DungeonState;

    expect(built.built[cell]).toMatchObject({ kind, level: 1, held: 0 });
    expect(effectOf(built, cell)?.text).not.toBe("");
    expect(apply(built, { type: "remove", cell })?.gold).toBeLessThan(500);
  }
});

it("counts every action, and pays the next building with a voucher", () => {
  const action: DungeonAction = { type: "build", kind: "orc", cell: ROW + 5 };
  const state = apply({ ...start(puzzle), hasVoucher: true }, action);

  expect(state).toMatchObject({ gold: start(puzzle).gold, hasVoucher: false, acts: 1 });
});

it("knows the actions of rooms, but not without a room", () => {
  for (const type of ["ransom", "trade", "sacrifice"] as const) {
    expect(isAction({ type, cell: 5 })).toBe(true);
    expect(isAction({ type })).toBe(false);
    expect(apply(start(puzzle), { type, cell: 5 })).toBeNull();
  }
});
