import { seededRandom } from "@/test/random.utils";
import {
  apply,
  costOf,
  HEROES,
  type Hero,
  isMonster,
  type LairPuzzle,
  type LairState,
  outcome,
  ROOMS,
  start,
} from "./lair.utils";
import {
  actionsOf,
  create,
  createSolver,
  isPuzzle,
  LEVELS,
  type Level,
  playCheapest,
  solution,
} from "./lair-create.utils";

/** A corridor along the first row: entrance, then the given rooms, then the dragon. */
const corridor = (rooms: LairPuzzle["rooms"], life: number, locked: number[] = []): LairPuzzle => ({
  hero: "warrior",
  life,
  rooms: [
    "entrance",
    ...rooms,
    "dragon",
    ...new Array<"empty">(ROOMS - rooms.length - 2).fill("empty"),
  ],
  locked,
  passages: [0, 1, 2, 3, 4].map((room) => [room, room + 1] as const),
});

describe("Lair", () => {
  it.each(Object.keys(LEVELS) as Level[])("digs %s dungeons that can be won", (level) => {
    for (const hero of Object.keys(HEROES) as Hero[]) {
      for (let seed = 1; seed <= 6; seed++) {
        const puzzle = create(hero, level, seededRandom(seed));
        const end = solution(puzzle).reduce(
          (state, action) => apply(state, action) as LairState,
          start(puzzle),
        );
        expect(isPuzzle(puzzle)).toBe(true);
        expect(outcome(end)).toBe("won");
        expect(end.life).toBeGreaterThan(0);

        if (level !== "easy") expect(outcome(playCheapest(puzzle, "attack"))).toBe("lost");
      }
    }
  });

  it("cannot be won with less life than the solver says, whatever the order", () => {
    for (let seed = 1; seed <= 5; seed++) {
      const random = seededRandom(seed);
      const puzzle = create("knight", "hard", random);
      const need = createSolver(puzzle).needOf(start(puzzle));
      expect(isPuzzle({ ...puzzle, life: need })).toBe(true);
      expect(isPuzzle({ ...puzzle, life: need - 1 })).toBe(false);

      for (let round = 0; round < 100; round++) {
        let state = start({ ...puzzle, life: need - 1 });

        while (!outcome(state)) {
          const actions = actionsOf(state);
          state = apply(state, actions[random(actions.length)] as { room: number }) as LairState;
        }

        expect(outcome(state)).toBe("lost");
      }
    }
  });

  it("works out a fight: the last blow is not answered", () => {
    expect(costOf("rat", { attack: 2, armour: 0, keys: 0 })).toBe(2);
    expect(costOf("rat", { attack: 4, armour: 0, keys: 0 })).toBe(0);
    expect(costOf("goblin", { attack: 2, armour: 1, keys: 0 })).toBe(4);
    expect(costOf("rat", { attack: 1, armour: 5, keys: 0 })).toBe(0);
  });

  it("takes finds, opens doors and grants one wish", () => {
    const puzzle = corridor(["key", "sword", "shrine", "potion"], 50, [2]);
    const first = apply(start(puzzle), { room: 1 }) as LairState;
    expect(first.keys).toBe(1);
    expect(apply(first, { room: 3 })).toBeNull();

    const second = apply(first, { room: 2 }) as LairState;
    expect([second.keys, second.attack]).toEqual([0, 4]);
    expect(apply(second, { room: 3 })).toBeNull();

    const third = apply(second, { room: 3, gift: "armour" }) as LairState;
    expect(third.armour).toBe(1);
    expect((apply(third, { room: 4 }) as LairState).life).toBe(50 + HEROES.warrior.potion);
  });

  it("is lost when every fight would be deadly or a key is missing", () => {
    expect(outcome(start(corridor(["orc"], 5)))).toBe("lost");
    expect(outcome(start(corridor(["sword"], 500, [1])))).toBe("lost");
    expect(isPuzzle(corridor(["sword"], 500, [1]))).toBe(false);
    expect(isMonster("orc") && !isMonster("sword")).toBe(true);
  });
});
