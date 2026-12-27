import { CLASSIC } from "@/test/dungeon.utils";
import { seededRandom } from "@/test/random.utils";
import { range } from "@/utils/grid.utils";
import {
  BOLTS,
  BOSSES,
  type Building,
  CHESTS,
  COOLDOWNS,
  COSTS,
  DECOY_HEALTH,
  GOLD,
  LEVELS,
  type Level,
  LIFE,
  MAP,
  MASTER_DAMAGE,
  MINE_GOLD,
  SKELETONS_MOST,
  TILES,
  WAVE_BREAK,
  WAVES,
} from "./dungeon.constants";
import type { DungeonAction, DungeonPuzzle, DungeonState, Hero } from "./dungeon.types";
import { apply, beforeLastWave, isPuzzle, obstacle, outcome, score, start } from "./dungeon.utils";
import { autoPlay, create } from "./dungeon-create.utils";
import { damageOf } from "./dungeon-damage.utils";
import { refundOf } from "./dungeon-economy.utils";
import { distancesTo, heroWay } from "./dungeon-map.utils";
import { healthOf, isRunning } from "./dungeon-raid.utils";
import { SEEDS, waveOf } from "./dungeon-waves.utils";

/** Row 3 is a straight corridor to the treasure and the throne at its end. */
const ROW = 3 * MAP.cols;
const ABOVE = ROW - MAP.cols;
const puzzle: DungeonPuzzle = {
  ...CLASSIC,
  level: "easy",
  grounds: range(TILES).map((cell) =>
    cell >= ROW && cell < ROW + MAP.cols ? "floor" : cell === 0 ? "granite" : "rock",
  ),
  entrance: ROW,
  treasure: ROW + MAP.cols - 2,
  throne: ROW + MAP.cols - 1,
  seed: 7,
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
  fullHealth: 100,
  gold: 1,
  stuck: 0,
  isFrozen: false,
  thawedAt: 0,
  burning: 0,
  burnDamage: 0,
  hasChest: false,
  hasFallen: false,
  ...change,
});
const raid = (heroes: Hero[], change: Partial<DungeonState> = {}) =>
  rich({ isWave: true, heroes, ...change });
const STEP: DungeonAction = { type: "step" };

describe("the mountain", () => {
  it.each(Object.keys(LEVELS) as Level[])("can be defended at level %s", (level) => {
    for (let seed = 1; seed <= 15; seed++) {
      const mountain = create({ level }, seededRandom(seed));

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
    expect(refundOf(once, { kind: "goblin", level: 3, health: 51 })).toBe(6);

    const removed = play(twice, { type: "remove", cell });
    expect(removed.built[cell]).toBeNull();
    expect(removed.gold).toBe(500 - 3 * COSTS.goblin + 6);
    expect(apply(removed, { type: "remove", cell })).toBeNull();
  });

  it("is possible during a wave, but not where somebody stands", () => {
    const state = raid([hero({ at: ROW + 4 })], {
      skeletons: [{ id: 1, health: 6, at: ROW + 6, from: ROW + 7 }],
    });

    expect(apply(state, build("goblin", ROW + 5))?.built[ROW + 5]).toMatchObject({ level: 1 });
    expect(obstacle(state, { type: "build", kind: "goblin", cell: ROW + 4 })).toBe("occupied");
    expect(obstacle(state, { type: "build", kind: "goblin", cell: ROW + 6 })).toBe("occupied");
  });

  it("never walls in a hero", () => {
    const side = [ABOVE + 6, ABOVE - MAP.cols + 6];
    const dug = play(rich(), ...side.map((cell): DungeonAction => ({ type: "dig", cell })));
    const fill: DungeonAction & { cell: number } = { type: "fill", cell: side[0] as number };

    expect(obstacle(dug, fill)).toBeNull();
    expect(obstacle({ ...dug, heroes: [hero({ at: side[1] as number })] }, fill)).toBe(
      "closes-way",
    );
  });

  it("pays less back for the wounded, and does not improve the fallen", () => {
    const cell = ROW + 2;
    const state = play(rich(), build("orc", cell));
    const fallen = {
      ...state,
      built: state.built.map((item) => (item ? { ...item, health: 0 } : item)),
    };

    expect(refundOf(state, { kind: "orc", level: 1, health: 14 })).toBe(2);
    expect(play(fallen, { type: "remove", cell }).gold).toBe(fallen.gold);
    expect(obstacle(fallen, { type: "improve", cell })).toBe("fallen");
  });

  it("can be taken back until time goes on", () => {
    const open = play(rich(), { type: "open" }, STEP);

    expect(open.newWorks).toBe(0);
    expect(play(open, build("spikes", ROW + 5)).newWorks).toBe(1);
    expect(play(open, build("spikes", ROW + 5), STEP).newWorks).toBe(0);
    expect(play(open, build("spikes", ROW + 5), { type: "close" }).newWorks).toBe(0);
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

describe("a wave", () => {
  it("is lost without a defence", () => {
    let end = play(start(puzzle), { type: "open" });

    while (!outcome(end)) end = play(end, { type: "finish" });

    expect(outcome(end)).toBe("lost");
    expect(end.beaten).toBeLessThan(3);
    expect(end.chests).toBeLessThan(CHESTS);
  });

  it("plays the rest exactly like its single steps", () => {
    const open = play(rich(), build("orc", ROW + 5), build("spikes", ROW + 4), { type: "open" });
    let stepped = open;

    while (stepped.beaten === 0) stepped = play(stepped, STEP);

    expect({ ...play(open, { type: "finish" }), acts: stepped.acts }).toEqual(stepped);
    expect(stepped.beaten).toBe(1);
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
    expect(saved).toMatchObject({ chests: CHESTS, bolts: BOLTS.perWave - 1, isWave: false });

    const gone = play(raid([{ ...thief, at: ROW + 2, hasChest: true }], { chests: 4 }), STEP);
    expect(gone).toMatchObject({ chests: 4, heroes: [], beaten: 1 });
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
    const full = healthOf({ kind: "warrior", strength: 1 }, "easy");
    const state = play(
      raid([
        hero({ id: 1, health: 3, fullHealth: full }),
        hero({ id: 2, health: full, fullHealth: full }),
        hero({ kind: "cleric" }),
      ]),
      STEP,
    );

    expect(state.heroes.map(({ health }) => health)).toEqual([4, full, 100]);
  });

  it("weakens fallen minions, unless they wait for a crypt, and lets the wounded rest", () => {
    const rested = (level: number, health: number, room?: Building) => {
      const base = play(rich(), build("goblin", ROW + 3));
      const housed = room ? play(base, build(room, ABOVE + 3)) : base;
      const built = housed.built.map((item, cell) =>
        cell === ROW + 3 && item ? { ...item, level, health } : item,
      );
      // The last hero is struck down, which ends the raid.
      const last = { ...housed, built, isWave: true, heroes: [hero({ at: ROW + 8, health: 1 })] };

      return play(last, { type: "bolt", cell: ROW + 8 }).built[ROW + 3];
    };

    expect(rested(1, 0)).toBeNull();
    expect(rested(2, 0)).toMatchObject({ level: 1, health: 17 });
    expect(rested(2, 0, "crypt")).toMatchObject({ level: 2, health: 0 });
    expect(rested(1, 5)).toMatchObject({ health: 7 });
  });

  it("brings 3 to 9 gold with a mine, not always the same", () => {
    const mined = Array.from({ length: 60 }, (_, seed) => {
      const last = { gold: 0, isWave: true, heroes: [hero({ health: 1 })], seed };
      const strike: DungeonAction = { type: "bolt", cell: ROW + 4 };
      const mine = play(rich(), build("mine", ABOVE + 3));

      return play({ ...mine, ...last }, strike).gold - play(rich(last), strike).gold;
    });

    expect([Math.min(...mined), Math.max(...mined)]).toEqual([MINE_GOLD.least, MINE_GOLD.most]);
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
  const withHeroes = (heroes: Hero[], state = lured) => ({ ...state, isWave: true, heroes });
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

    expect(end).toMatchObject({ isWave: false });
    expect(end.built[CHEST]).toMatchObject({ level: 1, health: 5 });
    expect(play(end, { type: "improve", cell: CHEST }).built[CHEST]).toMatchObject({
      level: 2,
      health: 5 + DECOY_HEALTH,
    });
  });

  it("plays the rest exactly like its single steps", () => {
    const open = play(lured, build("spikes", SIDE[0]), { type: "open" });
    let stepped = open;

    while (stepped.beaten === 0) stepped = play(stepped, STEP);

    expect({ ...play(open, { type: "finish" }), acts: stepped.acts }).toEqual(stepped);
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

describe("the gate", () => {
  it("stops only newcomers when it is closed", () => {
    const state = play(rich(), { type: "open" }, STEP, STEP, { type: "close" });
    const later = play(state, STEP);

    expect(state.heroes).toHaveLength(2);
    expect(later.heroes).toHaveLength(2);
    expect(later.queue).toEqual(state.queue);
    expect(later.heroes[0]?.at).not.toBe(state.heroes[0]?.at);
    expect(play(later, { type: "open" }, STEP).heroes).toHaveLength(3);
  });

  it("stops time when it is closed and nobody is inside", () => {
    const closed = play(rich(), { type: "open" }, { type: "close" });

    expect(isRunning(closed)).toBe(false);
    expect(apply(closed, STEP)).toBeNull();
    expect(apply(closed, { type: "finish" })).toBeNull();
    expect(apply(closed, { type: "close" })).toBeNull();
  });

  it("lets the next wave come by itself after a break", () => {
    const beaten = play(raid([hero({ health: 1 })], { isGateOpen: true }), {
      type: "bolt",
      cell: ROW + 4,
    });
    const steps = new Array<DungeonAction>(WAVE_BREAK).fill(STEP);

    expect(play(beaten, ...steps)).toMatchObject({ isWave: false, heroes: [], pause: 0 });
    expect(play(beaten, ...steps, STEP)).toMatchObject({ isWave: true, bolts: BOLTS.perWave });
    expect(play(beaten, ...steps, STEP).heroes).toHaveLength(1);
  });

  it("goes back to before the lost wave, closed", () => {
    const open: DungeonAction = { type: "open" };
    const skip: DungeonAction = { type: "finish" };
    const work = build("spikes", ROW + 5);

    expect(beforeLastWave([work, open, STEP, STEP], puzzle)).toEqual([work]);

    const actions = [build("crossbow", ABOVE + 5), build("crossbow", ABOVE + 8), open, skip, STEP];
    const kept = beforeLastWave([...actions, skip], puzzle);
    const state = play(start(puzzle), ...kept);

    expect(kept).toEqual([...actions, { type: "close" }]);
    expect(state).toMatchObject({ beaten: 1, isWave: false });
    expect(isRunning(state)).toBe(false);
  });
});

describe("the waves", () => {
  const wavesOf = (seed: number) => range(WAVES).map((i) => waveOf({ ...puzzle, seed }, i));
  const healthIn = (wave: ReturnType<typeof wavesOf>[number]) =>
    wave.reduce((sum, group) => sum + group.count * healthOf(group, "easy"), 0);
  const rounds = Array.from({ length: 50 }, (_, i) => wavesOf(i * 1009));

  it("are the same for the same seed only", () => {
    expect(wavesOf(5)).toEqual(wavesOf(5));
    expect(wavesOf(5)).not.toEqual(wavesOf(6));
  });

  it("are sometimes weaker than the one before, and end with a boss", () => {
    for (const waves of rounds) {
      const healths = waves.map(healthIn);

      expect(waves).toHaveLength(WAVES);
      expect(healths.filter((health, i) => health < (healths[i - 1] ?? 0)).length).toBeGreaterThan(
        1,
      );
      expect(BOSSES).toContain(waves.at(-1)?.[0]?.kind);
    }
  });

  it("are many weak heroes or a few strong ones", () => {
    const groups = rounds.flat(2);

    expect(groups.some(({ count, strength }) => count >= 10 && strength < 1)).toBe(true);
    expect(groups.some(({ count, strength }) => count <= 2 && strength >= 1.5)).toBe(true);
  });
});

describe("the dark wizard", () => {
  const cell = ROW + 6;
  const cast = (seed: number, heroes: Hero[]) =>
    play(
      { ...raid(heroes), ...play(rich(), build("wizard", cell)), isWave: true, heroes, seed },
      STEP,
    );
  const two = [hero({ id: 1, at: ROW + 3 }), hero({ id: 2, at: ROW + 3 })];
  const results = Array.from({ length: 30 }, (_, seed) => cast(seed, two));

  it("freezes a hero, who misses a step and then is safe from ice", () => {
    const frozen = results.find(({ heroes }) => heroes[0]?.isFrozen) as DungeonState;
    const { at, health, thawedAt } = frozen.heroes[0] as Hero;
    const next = play({ ...frozen, built: rich().built }, STEP);

    expect(health).toBe(99);
    expect(next.heroes[0]).toMatchObject({ at, isFrozen: false });
    expect(thawedAt).toBeGreaterThan(next.clock);
    expect(play(next, STEP).heroes[0]?.at).toBe(at + 1);

    const safe = two.map((each) => ({ ...each, thawedAt: 99 }));
    const again = Array.from({ length: 30 }, (_, seed) => cast(seed, safe));
    expect(again.some(({ heroes }) => heroes[0]?.isFrozen)).toBe(false);
  });

  it("sets a hero on fire for three steps", () => {
    const burning = results.find(({ heroes }) => heroes[0]?.burning) as DungeonState;
    const alone = { ...burning, built: rich().built };

    expect(play(alone, STEP).heroes[0]).toMatchObject({ health: 99, burning: 2 });
    expect(play(alone, STEP, STEP, STEP, STEP).heroes[0]).toMatchObject({ health: 97, burning: 0 });
  });

  it("throws plasma at everybody on a tile", () => {
    expect(
      results.some(
        ({ heroes }) => heroes.length === 2 && heroes.every((each) => each.health === 97),
      ),
    ).toBe(true);
  });
});

describe("the necromancer", () => {
  const cell = ROW + 9;
  const home = play(rich(), build("necromancer", cell), build("spikes", ROW + 7));
  const fight = (change: Partial<DungeonState>) => ({
    ...home,
    isWave: true,
    heroes: [hero({ at: ROW + 1, stuck: 99 })],
    ...change,
  });
  const steps = (count: number) => new Array<DungeonAction>(count).fill(STEP);

  it("needs the remains of a defeated hero", () => {
    expect(play(fight({}), STEP).skeletons).toHaveLength(0);

    const fallen = play(
      fight({ heroes: [hero({ at: ROW + 1, health: 1 }), hero({ id: 5, at: ROW + 2 })] }),
      {
        type: "bolt",
        cell: ROW + 1,
      },
    );
    expect(fallen.remains).toBe(1);
    expect(play(fallen, STEP)).toMatchObject({ remains: 0, skeletons: [{ from: cell }] });
  });

  it.each([1, 2, 3])("raises its limit at level %s", (level) => {
    const built = home.built.map((item, at) => (at === cell && item ? { ...item, level } : item));
    const state = play(fight({ built, remains: 9 }), ...steps(25));

    expect(state.skeletons).toHaveLength(SKELETONS_MOST[level] ?? 0);
  });

  it("sends skeletons over traps to the hero, where they block and strike", () => {
    const state = play(fight({ remains: 1 }), ...steps(8));

    expect(state.skeletons[0]).toMatchObject({ at: ROW + 2, health: 6 });
    expect(play(state, STEP).heroes[0]?.health).toBe((state.heroes[0]?.health ?? 0) - 1);

    const free = { ...state, heroes: [hero({ at: ROW + 1 })] };
    expect(play(free, STEP)).toMatchObject({
      skeletons: [{ health: 5 }],
      heroes: [{ at: ROW + 1 }],
    });
    expect(play(free, ...steps(6)).skeletons).toHaveLength(0);
  });

  it("loses its skeletons at the end of the wave", () => {
    const state = play(fight({ remains: 1 }), STEP);
    const last = { ...state, heroes: [hero({ at: ROW + 1, health: 1 })] };

    expect(play(last, { type: "bolt", cell: ROW + 1 })).toMatchObject({ skeletons: [], beaten: 1 });
  });
});

describe("rooms with a cooldown", () => {
  const cell = ROW + 8;
  const housed = (room: Building, health: number, change: Partial<DungeonState> = {}) => {
    const state = play(rich(), build(room, ABOVE + 8), build("goblin", cell));

    return {
      ...state,
      isWave: true,
      heroes: [hero({ at: ROW + 1, stuck: 99 })],
      built: state.built.map((item) => (item?.kind === "goblin" ? { ...item, health } : item)),
      ...change,
    };
  };
  const wound = (state: DungeonState, health: number): DungeonState => ({
    ...state,
    built: state.built.map((item) => (item?.kind === "goblin" ? { ...item, health } : item)),
  });

  it.each([
    ["kitchen", 3],
    ["crypt", 0],
  ] as const)("a %s helps at once, and again only after its rest", (room, health) => {
    let state = play(housed(room, health), STEP);
    expect(state.built[cell]?.health).toBe(17);

    state = wound(state, health);

    for (let step = 1; step < COOLDOWNS[room]; step++) state = play(state, STEP);

    expect(state.built[cell]?.health).toBe(health);
    expect(play(state, STEP).built[cell]?.health).toBe(17);
  });

  it("a kitchen does not waste its rest on a scratch during a fight", () => {
    expect(play(housed("kitchen", 15), STEP).built[cell]?.health).toBe(15);

    const calm = housed("kitchen", 15, { heroes: [], isWave: false, isGateOpen: true, pause: 3 });
    expect(play(calm, STEP).built[cell]?.health).toBe(17);
  });

  it("a crypt waits until the tile is free", () => {
    const heroes = [hero({ at: cell, stuck: 99 })];

    expect(play(housed("crypt", 0, { heroes }), STEP).built[cell]?.health).toBe(0);
  });
});

it("rejects rounds without a valid seed", () => {
  const { seed, ...old } = puzzle;

  expect(seed).toBeLessThan(SEEDS);
  expect(isPuzzle(old)).toBe(false);
  expect(isPuzzle({ ...puzzle, seed: -1 })).toBe(false);
});
