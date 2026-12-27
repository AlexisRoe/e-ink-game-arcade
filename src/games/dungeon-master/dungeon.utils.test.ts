import { seededRandom } from "@/test/random.utils";
import { range } from "@/utils/grid.utils";
import {
  BOLTS,
  type Building,
  CHESTS,
  COSTS,
  DECOY_HEALTH,
  GOLD,
  LEVELS,
  type Level,
  LIFE,
  MAP,
  MASTER_DAMAGE,
  TILES,
} from "./dungeon.constants";
import type { DungeonAction, DungeonPuzzle, DungeonState, Hero } from "./dungeon.types";
import { apply, isPuzzle, obstacle, outcome, refundOf, score, start } from "./dungeon.utils";
import { autoPlay, create } from "./dungeon-create.utils";
import { distancesTo, heroWay } from "./dungeon-map.utils";
import { damageOf, healthOf } from "./dungeon-raid.utils";

/** Row 3 is a straight corridor to the treasure and the throne at its end. */
const ROW = 3 * MAP.cols;
const ABOVE = ROW - MAP.cols;
const puzzle: DungeonPuzzle = {
  level: "easy",
  grounds: range(TILES).map((cell) =>
    cell >= ROW && cell < ROW + MAP.cols ? "floor" : cell === 0 ? "granite" : "rock",
  ),
  entrance: ROW,
  treasure: ROW + MAP.cols - 2,
  throne: ROW + MAP.cols - 1,
};
const rich = (change: Partial<DungeonState> = {}): DungeonState => ({
  ...start(puzzle),
  gold: 500,
  ...change,
});
const play = (state: DungeonState, ...actions: DungeonAction[]) =>
  actions.reduce((now, action) => {
    const next = apply(now, action);

    if (!next) throw new Error(`illegal: ${JSON.stringify(action)}`);

    return next;
  }, state);
const build = (kind: Building, cell: number): DungeonAction => ({ type: "build", kind, cell });
const hero = (change: Partial<Hero>): Hero => ({
  id: 99,
  kind: "warrior",
  health: 100,
  at: ROW + 4,
  stuck: 0,
  hasChest: false,
  ...change,
});
const raid = (heroes: Hero[], change: Partial<DungeonState> = {}) =>
  rich({ isRaided: true, heroes, ...change });
const STEP: DungeonAction = { type: "step" };

describe("the mountain", () => {
  it.each(Object.keys(LEVELS) as Level[])("can be defended at level %s", (level) => {
    for (let seed = 1; seed <= 15; seed++) {
      const mountain = create(level, seededRandom(seed));

      expect(isPuzzle(mountain)).toBe(true);
      expect(outcome(autoPlay(mountain).end)).toBe("won");
    }
  });

  it("is dug and filled next to the floor, but a way stays open", () => {
    const state = start(puzzle);
    const dug = play(state, { type: "dig", cell: ABOVE + 3 });

    expect(dug.gold).toBe(GOLD.start - GOLD.dig);
    expect(obstacle(state, { type: "dig", cell: ABOVE - MAP.cols + 3 })).toBe("unreachable");
    expect(obstacle(state, { type: "dig", cell: 0 })).toBe("granite");
    expect(obstacle(state, { type: "dig", cell: ROW + 3 })).toBe("needs-rock");
    expect(obstacle(state, { type: "fill", cell: ROW + 3 })).toBe("closes-way");
    expect(obstacle(state, { type: "fill", cell: ABOVE + 3 })).toBe("needs-floor");
    expect(obstacle(state, { type: "fill", cell: puzzle.treasure })).toBe("special");
    expect(play(dug, { type: "fill", cell: ABOVE + 3 }).grounds).toEqual(puzzle.grounds);
  });

  it("leads the heroes along a detour when their way is filled", () => {
    const detour = [ABOVE + 3, ABOVE + 4, ABOVE + 5].map(
      (cell): DungeonAction => ({ type: "dig", cell }),
    );
    const state = play(rich(), ...detour, { type: "fill", cell: ROW + 4 });

    expect(heroWay(start(puzzle))).toHaveLength(MAP.cols - 1);
    expect(heroWay(state)).toHaveLength(MAP.cols + 1);
    expect(heroWay(state)).toContain(ABOVE + 4);
  });

  it("gives gold for a vein", () => {
    const grounds = puzzle.grounds.map((ground, cell) => (cell === ABOVE ? "vein" : ground));
    const state = play(start({ ...puzzle, grounds }), { type: "dig", cell: ABOVE });

    expect(state.gold).toBe(GOLD.start - GOLD.dig + GOLD.vein);
  });
});

describe("building", () => {
  it("puts rooms and crossbows into the rock, and the rest on the floor", () => {
    const state = rich();

    expect(obstacle(state, { type: "build", kind: "kitchen", cell: ROW + 2 })).toBe("needs-rock");
    expect(obstacle(state, { type: "build", kind: "crossbow", cell: ROW + 2 })).toBe("needs-rock");
    expect(obstacle(state, { type: "build", kind: "arena", cell: 1 })).toBe("unreachable");
    expect(obstacle(state, { type: "build", kind: "orc", cell: ABOVE })).toBe("needs-floor");
    expect(obstacle({ ...state, gold: 1 }, { type: "build", kind: "orc", cell: ROW + 1 })).toBe(
      "gold",
    );
  });

  it("improves, removes for half the price, and knows its limits", () => {
    const cell = ROW + 2;
    const once = play(rich(), build("goblin", cell), { type: "improve", cell });
    const twice = play(once, { type: "improve", cell });

    expect(once.built[cell]).toMatchObject({ level: 2, health: 34 });
    expect(obstacle(once, { type: "build", kind: "tar", cell })).toBe("taken");
    expect(obstacle(twice, { type: "improve", cell })).toBe("highest");
    expect(refundOf({ kind: "goblin", level: 3 })).toBe(6);

    const removed = play(twice, { type: "remove", cell });
    expect(removed.built[cell]).toBeNull();
    expect(removed.gold).toBe(500 - 3 * COSTS.goblin + 6);
    expect(apply(removed, { type: "remove", cell })).toBeNull();
  });

  it("is not possible during a raid", () => {
    const state = play(rich(), { type: "open" });

    expect(apply(state, build("goblin", ROW + 2))).toBeNull();
    expect(apply(state, { type: "open" })).toBeNull();
    expect(apply(rich(), STEP)).toBeNull();
  });

  it("helps minions close to an arena, but not traps", () => {
    const state = play(
      rich(),
      build("arena", ABOVE + 2),
      build("goblin", ROW + 3),
      build("goblin", ROW + 6),
      build("spikes", ROW + 2),
    );

    expect([ROW + 3, ROW + 6, ROW + 2].map((cell) => damageOf(state, cell))).toEqual([2, 1, 2]);
  });
});

describe("a raid", () => {
  it("is lost without a defence", () => {
    const end = play(start(puzzle), { type: "open" }, { type: "finish" });
    const second = outcome(end) ? end : play(end, { type: "open" }, { type: "finish" });

    expect(outcome(second)).toBe("lost");
    expect(second.chests).toBeLessThan(CHESTS);
  });

  it("plays the rest exactly like its single steps", () => {
    const open = play(rich(), build("orc", ROW + 5), build("spikes", ROW + 4), { type: "open" });
    let stepped = open;

    while (stepped.isRaided) stepped = play(stepped, STEP);

    expect(play(open, { type: "finish" })).toEqual(stepped);
    expect(stepped.raid).toBe(1);
  });

  it("loses a chest when a thief gets out, and gets it back when it falls", () => {
    const thief = hero({ kind: "thief", at: puzzle.treasure - 1 });
    const stolen = play(raid([thief]), STEP);
    expect(stolen).toMatchObject({ chests: CHESTS - 1 });
    expect(stolen.heroes[0]).toMatchObject({ hasChest: true });

    const saved = play(
      raid([{ ...thief, at: ROW + 6, health: 1, hasChest: true }], { chests: 4 }),
      { type: "bolt", cell: ROW + 6 },
    );
    expect(saved).toMatchObject({ chests: CHESTS, bolts: BOLTS.perRaid - 1, isRaided: false });

    const gone = play(raid([{ ...thief, at: ROW + 2, hasChest: true }], { chests: 4 }), STEP);
    expect(gone).toMatchObject({ chests: 4, heroes: [], raid: 1 });
    expect(
      outcome(play(raid([{ ...thief, at: ROW + 1, hasChest: true }], { chests: 0 }), STEP)),
    ).toBe("lost");
  });

  it("lets knights attack the master, who strikes back", () => {
    const state = play(raid([hero({ kind: "knight", at: puzzle.treasure })]), STEP);

    expect(state).toMatchObject({ life: LIFE - 2, chests: CHESTS });
    expect(state.heroes[0]?.health).toBe(100 - MASTER_DAMAGE);
    expect(outcome({ ...state, life: 0 })).toBe("lost");
  });

  it("stops heroes with minions and tar", () => {
    const blocked = play(play(rich(), build("orc", ROW + 5)), { type: "open" });
    const fight = play({ ...blocked, queue: [], heroes: [hero({})] }, STEP);
    expect(fight.heroes[0]).toMatchObject({ at: ROW + 4, health: 98 });
    expect(fight.built[ROW + 5]?.health).toBe(27);

    const sticky = play(play(rich(), build("tar", ROW + 5)), { type: "open" });
    const stuck = play({ ...sticky, queue: [], heroes: [hero({})] }, STEP, STEP);
    expect(stuck.heroes[0]?.at).toBe(ROW + 5);
    expect(play(stuck, STEP).heroes[0]?.at).toBe(ROW + 6);
  });

  it("lets clerics heal others, but nobody beyond full health", () => {
    const full = healthOf("warrior", "easy");
    const state = play(
      raid([hero({ id: 1, health: 3 }), hero({ id: 2, health: full }), hero({ kind: "cleric" })]),
      STEP,
    );

    expect(state.heroes.map(({ health }) => health)).toEqual([4, full, 100]);
  });

  it("weakens fallen minions, unless a crypt is near, and heals the wounded", () => {
    const rested = (level: number, health: number, room?: Building) => {
      const base = play(rich(), build("goblin", ROW + 3));
      const housed = room ? play(base, build(room, ABOVE + 3)) : base;
      const built = housed.built.map((item, cell) =>
        cell === ROW + 3 && item ? { ...item, level, health } : item,
      );
      // The last hero is struck down, which ends the raid.
      const last = { ...housed, built, isRaided: true, heroes: [hero({ at: ROW + 8, health: 1 })] };

      return play(last, { type: "bolt", cell: ROW + 8 }).built[ROW + 3];
    };

    expect(rested(1, 0)).toBeNull();
    expect(rested(2, 0)).toMatchObject({ level: 1, health: 17 });
    expect(rested(2, 0, "crypt")).toMatchObject({ level: 2, health: 4 });
    expect(rested(1, 5)).toMatchObject({ health: 7 });
    expect(rested(1, 5, "kitchen")).toMatchObject({ health: 17 });
  });

  it("brings more gold with a mine", () => {
    const end = (state: DungeonState) =>
      play(
        { ...state, gold: 0, isRaided: true, heroes: [hero({ health: 1 })] },
        { type: "bolt", cell: ROW + 4 },
      ).gold;

    expect(end(play(rich(), build("mine", ABOVE + 3))) - end(rich())).toBe(3);
  });

  it("needs a bolt and a target to strike", () => {
    expect(apply(raid([hero({})]), { type: "bolt", cell: ROW + 1 })).toBeNull();
    expect(apply(raid([hero({})], { bolts: 0 }), { type: "bolt", cell: ROW + 4 })).toBeNull();
  });

  it("scores 100 for a perfect defence", () => {
    expect(score(start(puzzle))).toBe(100);
  });
});

describe("a gold chest", () => {
  /** A side path of two tiles up from column 6, with a chest at its end. */
  const SIDE = [ABOVE + 6, ABOVE - MAP.cols + 6] as const;
  const CHEST = SIDE[1];
  const lured = play(
    rich(),
    ...SIDE.map((cell): DungeonAction => ({ type: "dig", cell })),
    build("decoy", CHEST),
  );
  const withHeroes = (heroes: Hero[], state = lured) => ({ ...state, isRaided: true, heroes });
  const wounded = (health: number, state = lured): DungeonState => ({
    ...state,
    built: state.built.map((item, cell) => (cell === CHEST && item ? { ...item, health } : item)),
  });

  it.each(["warrior", "knight"] as const)("lures a %s off its way", (kind) => {
    const state = play(withHeroes([hero({ kind, at: ROW + 6 })]), STEP, STEP);

    expect(state.heroes[0]?.at).toBe(SIDE[0]);
    expect(state.built[CHEST]?.health).toBe(DECOY_HEALTH - (kind === "knight" ? 2 : 1));
  });

  it("vanishes when it is empty, and the heroes go deeper at once", () => {
    const heroes = [hero({ id: 1, at: SIDE[0] }), hero({ id: 2, at: SIDE[0] })];
    const state = play(withHeroes(heroes, wounded(1)), STEP);

    expect(state.built[CHEST]).toBeNull();
    expect(state.heroes.map(({ at }) => at)).toEqual([SIDE[0], ROW + 6]);
    expect(play(state, STEP, STEP).heroes.map(({ at }) => at)).toEqual([ROW + 7, ROW + 8]);
  });

  it("does not stop a hero who already carries a chest", () => {
    const state = play(withHeroes([hero({ at: ROW + 6, hasChest: true })]), STEP);

    expect(state.heroes[0]?.at).toBe(ROW + 5);
  });

  it("is visited in the order of distance, which the way shows", () => {
    const state = play(lured, build("decoy", ROW + 9));
    const way = heroWay(state);

    expect(way).toContain(CHEST);
    expect(way.indexOf(CHEST)).toBeLessThan(way.indexOf(ROW + 9));
    expect(way).toContain(puzzle.throne);
    expect(play(withHeroes([hero({ at: ROW + 7 })], state), STEP).heroes[0]?.at).toBe(ROW + 8);
  });

  it("lures nobody when it cannot be reached", () => {
    const state = play(lured, { type: "fill", cell: SIDE[0] });

    expect(heroWay(state)).not.toContain(CHEST);
    expect(play(withHeroes([hero({ at: ROW + 6 })], state), STEP).heroes[0]?.at).toBe(ROW + 7);
  });

  it("keeps its damage after a raid, and gets more health when improved", () => {
    const end = play(withHeroes([hero({ at: ROW + 8, health: 1 })], wounded(5)), {
      type: "bolt",
      cell: ROW + 8,
    });

    expect(end).toMatchObject({ isRaided: false });
    expect(end.built[CHEST]).toMatchObject({ level: 1, health: 5 });
    expect(play(end, { type: "improve", cell: CHEST }).built[CHEST]).toMatchObject({
      level: 2,
      health: 5 + DECOY_HEALTH,
    });
  });

  it("plays the rest exactly like its single steps", () => {
    const open = play(lured, build("spikes", SIDE[0]), { type: "open" });
    let stepped = open;

    while (stepped.isRaided) stepped = play(stepped, STEP);

    expect(play(open, { type: "finish" })).toEqual(stepped);
  });

  it("sends nobody to the throne from a side path", () => {
    // The tile above the throne is only joined to the corridor far away from it.
    const loop = range(8).map((i) => ABOVE + 6 + i);
    const grounds = puzzle.grounds.map((ground, cell) => (loop.includes(cell) ? "floor" : ground));
    const state = { ...rich(), grounds };
    const above = puzzle.throne - MAP.cols;
    const target = play(state, build("decoy", ROW + 2));

    expect(distancesTo(state, ROW + 2)[puzzle.throne]).toBe(Number.POSITIVE_INFINITY);
    expect(play(withHeroes([hero({ kind: "knight", at: above })], target), STEP)).toMatchObject({
      life: LIFE,
    });
  });
});

it("rejects mountains without a way", () => {
  const grounds = puzzle.grounds.map((ground, cell) => (cell === ROW + 5 ? "rock" : ground));

  expect(isPuzzle(puzzle)).toBe(true);
  expect(isPuzzle({ ...puzzle, grounds })).toBe(false);
  expect(isPuzzle({ ...puzzle, throne: puzzle.treasure })).toBe(false);
});
