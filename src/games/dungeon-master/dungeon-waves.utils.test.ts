import { STORED_ACTIONS_MAX } from "@/storage/storage.constants";
import { CLASSIC } from "@/test/dungeon.utils";
import { range, withItem } from "@/utils/grid.utils";
import {
  BOSSES,
  type HeroKind,
  type Length,
  type Level,
  MAP,
  MASTER_DAMAGE,
  MOST_ACTS,
  TILES,
  WAVE_COUNTS,
} from "./dungeon.constants";
import type { Built, DungeonPuzzle, DungeonState, Hero } from "./dungeon.types";
import { apply, outcome, score, start } from "./dungeon.utils";
import { damagePerHero } from "./dungeon-bosses.utils";
import { hurt } from "./dungeon-damage.utils";
import { heroWay } from "./dungeon-map.utils";
import game from "./dungeon-master.game";
import { hasPaladin, healthOfWave, waveOf } from "./dungeon-waves.utils";

const ROW = 3 * MAP.cols;
const SIDE = ROW + 2 - MAP.cols;
const puzzle: DungeonPuzzle = {
  ...CLASSIC,
  level: "easy",
  // A corridor with a dead end above its third tile.
  grounds: range(TILES).map((cell) =>
    (cell >= ROW && cell < ROW + MAP.cols) || cell === SIDE ? "floor" : "rock",
  ),
  entrance: ROW,
  treasure: ROW + MAP.cols - 2,
  throne: ROW + MAP.cols - 1,
  seed: 7,
};
const SEEDS = range(300).map((i) => i * 7919);
const wavesOf = (
  length: Length,
  seed: number,
  count = WAVE_COUNTS[length],
  level: Level = "easy",
) => range(count).map((index) => waveOf({ level, length, seed }, index));

const hero = (kind: HeroKind, id: number, at: number, change: Partial<Hero> = {}): Hero => ({
  id,
  kind,
  health: 100,
  fullHealth: 100,
  gold: 1,
  at,
  stuck: 0,
  isFrozen: false,
  thawedAt: 0,
  burning: 0,
  burnDamage: 0,
  hasChest: false,
  hasFallen: false,
  ...change,
});
const raid = (heroes: Hero[], change: Partial<DungeonState> = {}): DungeonState => ({
  ...start(puzzle),
  isWave: true,
  heroes,
  ...change,
});
const step = (state: DungeonState) => apply(state, { type: "step" }) as DungeonState;
const item = (kind: Built["kind"], health = 0): Built => ({
  kind,
  level: 1,
  health,
  readyAt: 0,
  held: 0,
});

describe("the last wave", () => {
  it.each([
    ["8", "easy"],
    ["12", "easy"],
    ["12", "hard"],
  ] as const)("of %s on %s is led by a boss and beats every wave before", (length, level) => {
    const bosses = SEEDS.map((seed) => {
      const waves = wavesOf(length, seed, WAVE_COUNTS[length], level);
      const healths = waves.map(healthOfWave);
      const last = healths.pop() ?? 0;

      expect(last).toBeGreaterThan(Math.max(...healths));
      expect(waves.flat().filter(({ kind }) => BOSSES.includes(kind as never))).toHaveLength(1);

      return waves.at(-1)?.[0]?.kind;
    });

    expect(new Set(bosses)).toEqual(new Set(BOSSES));
  });

  it("has about 270 health in a round of 12 waves", () => {
    const healths = SEEDS.map((seed) => healthOfWave(wavesOf("12", seed).at(-1) ?? []));

    expect(Math.min(...healths)).toBeGreaterThanOrEqual(265);
    expect(Math.max(...healths)).toBeLessThan(285);
  });
});

describe("the waves", () => {
  it("are the same in any order, also when rounds are mixed", () => {
    const forward = wavesOf("endless", 5, 30);
    const other = wavesOf("8", 5);

    expect(forward.slice(0, 8)).not.toEqual(other);

    for (const index of range(30).toReversed()) {
      expect(waveOf({ level: "easy", length: "endless", seed: 5 }, index)).toEqual(forward[index]);
      expect(waveOf({ level: "easy", length: "8", seed: 5 }, index % 8)).toEqual(other[index % 8]);
    }
  });

  it("have at most four kinds, each of them once and not too often", () => {
    for (const seed of SEEDS) {
      for (const groups of wavesOf("endless", seed, 60)) {
        expect(groups.length).toBeLessThanOrEqual(4);
        expect(new Set(groups.map(({ kind }) => kind)).size).toBe(groups.length);
        expect(Math.max(...groups.map(({ count }) => count))).toBeLessThanOrEqual(50);
      }
    }
  });

  it("sometimes bring paladins instead of knights", () => {
    const kinds = SEEDS.flatMap((seed) =>
      wavesOf("12", seed)
        .filter((groups) => groups.some(({ kind }) => kind === "cleric"))
        .map((groups) => groups.filter(({ kind }) => kind === "knight" || kind === "paladin")),
    );

    expect(kinds.every((groups) => groups.length === 1)).toBe(true);
    expect(new Set(kinds.map(([group]) => group?.kind))).toEqual(new Set(["knight", "paladin"]));
  });
});

describe("the hard level", () => {
  /** Mean health of the first `count` waves, counted from `from`. */
  const mean = (level: Level, from: number, count: number) =>
    SEEDS.reduce(
      (sum, seed) =>
        sum +
        range(count).reduce(
          (all, i) => all + healthOfWave(waveOf({ level, length: "12", seed }, from + i)),
          0,
        ),
      0,
    ) /
    (SEEDS.length * count);

  it("has stronger waves from the eighth to the eleventh, and the same ones before", () => {
    expect(mean("hard", 0, 7)).toBe(mean("normal", 0, 7));
    expect(mean("hard", 7, 4)).toBeGreaterThan(mean("normal", 7, 4) * 1.1);
    expect(mean("normal", 7, 4)).toBe(mean("easy", 7, 4));
  });

  it("starts an endless round like one of twelve waves", () => {
    expect(wavesOf("endless", 7, 12, "hard")).toEqual(wavesOf("12", 7, 12, "hard"));
  });
});

describe("a boss", () => {
  it("made of stone shrugs weak hits off, but not those of the master", () => {
    const golem = hero("golem", 1, ROW + 4);
    const taken = (damage: number, attacker: "master" | "dungeon") =>
      damagePerHero(raid([golem]), [golem], damage, attacker).get(1);

    expect([1, 2, 3, 6].map((damage) => taken(damage, "dungeon"))).toEqual([0, 0, 1, 4]);
    expect(taken(MASTER_DAMAGE, "master")).toBe(MASTER_DAMAGE);
  });

  it("with a crown lets the first guard beside him take his damage", () => {
    const king = hero("king", 1, ROW + 4);
    const guards = [hero("warrior", 3, ROW + 5), hero("cleric", 2, ROW + 3)];
    const far = hero("warrior", 4, ROW + 7);
    const healths = (heroes: Hero[], targets: Hero[]) =>
      hurt(raid(heroes), targets, 5).heroes.map(({ health }) => health);

    expect(healths([king, ...guards, far], [king])).toEqual([100, 100, 95, 100]);
    // Who strikes both hits the guard twice.
    expect(healths([king, ...guards, far], [king, ...guards])).toEqual([100, 95, 90, 100]);
    expect(healths([king, far], [king])).toEqual([95, 100]);
  });

  it("pays for a guard that falls for him", () => {
    const king = hero("king", 1, ROW + 4);
    const state = raid([king, hero("warrior", 2, ROW + 4, { health: 3, gold: 2 })]);

    expect(hurt(state, [king], 5)).toMatchObject({ gold: state.gold + 2, remains: 1 });
  });
});

describe("a paladin", () => {
  const decoy = (state: DungeonState) => ({
    ...state,
    built: withItem(state.built, SIDE, item("decoy", 30)),
  });

  it("walks past a gold chest", () => {
    const at = ROW + 2;
    const state = step(decoy(raid([hero("paladin", 1, at), hero("knight", 2, at)])));

    expect(state.heroes.map((each) => each.at)).toEqual([at + 1, at]);
    expect(state.built[SIDE]?.health).toBe(28);
  });

  it("cannot be frozen, but burns", () => {
    const wizard = withItem(start(puzzle).built, ROW + 6, item("wizard", 12));
    const results = (kind: HeroKind) =>
      range(40).map((seed) => step(raid([hero(kind, 1, ROW + 3)], { built: wizard, seed })));

    expect(results("knight").some(({ heroes }) => heroes[0]?.isFrozen)).toBe(true);
    expect(results("paladin").some(({ heroes }) => heroes[0]?.isFrozen)).toBe(false);
    expect(results("paladin").some(({ heroes }) => heroes[0]?.burning)).toBe(true);
  });

  it("has a way of its own when gold lures the others", () => {
    // A loop above the corridor, with the chest at its far end.
    const top = ROW - 2 * MAP.cols;
    const loop = [1, 2, 3, 4, 5].map((x) => top + x).concat(ROW - MAP.cols + 1, ROW - MAP.cols + 5);
    const state = {
      ...start({
        ...puzzle,
        grounds: puzzle.grounds.map((ground, cell) =>
          loop.includes(cell) ? "floor" : cell === SIDE ? "rock" : ground,
        ),
      }),
      built: withItem(start(puzzle).built, top + 4, item("decoy", 30)),
    };

    expect(heroWay(state)).not.toContain(ROW + 2);
    expect(heroWay(state, true)).toContain(ROW + 2);
  });

  it("is announced with its wave", () => {
    const seed = SEEDS.find((each) =>
      waveOf({ level: "easy", length: "12", seed: each }, 4).some(({ kind }) => kind === "paladin"),
    ) as number;

    expect(hasPaladin({ level: "easy", length: "12", seed, beaten: 4 })).toBe(true);
    expect(hasPaladin({ level: "easy", length: "12", seed, beaten: 0 })).toBe(false);
  });
});

describe("an endless round", () => {
  const endless = { ...start({ ...puzzle, length: "endless" }), beaten: 15 };

  it("counts the waves, and is lost like any other", () => {
    const lost = { ...endless, life: 0 };

    expect(outcome(endless)).toBeNull();
    expect(outcome(lost)).toBe("lost");
    expect(score(lost)).toBe(15);
    expect(game.figures(endless)[0]).toEqual({ label: "Wave", value: "16" });
    expect(game.figures(lost)[0]).toEqual({ label: "Waves beaten", value: 15 });
  });

  it("ends while it still can be stored", () => {
    const long = { ...endless, acts: MOST_ACTS - 1 };
    const over = apply(long, { type: "open" }) as DungeonState;

    expect(MOST_ACTS).toBeLessThan(STORED_ACTIONS_MAX);
    expect(outcome(long)).toBeNull();
    expect(outcome(over)).toBe("won");
    expect(game.headline?.(over)).toBe("Nobody dares to come any more");
    expect(apply(over, { type: "close" })).toBeNull();
  });

  it("cannot be tried again", () => {
    expect(game.isEndless?.({ length: "endless" })).toBe(true);
    expect(game.canRetry?.({ length: "endless" })).toBe(false);
    expect(game.isEndless?.({})).toBe(false);
    expect(game.canRetry?.({ length: "8" })).toBe(true);
  });
});
