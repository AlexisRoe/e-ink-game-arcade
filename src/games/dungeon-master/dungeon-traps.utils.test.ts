import { CLASSIC } from "@/test/dungeon.utils";
import { range } from "@/utils/grid.utils";
import {
  BALLISTA,
  BLAST,
  type Building,
  CHESTS,
  COSTS,
  DOOR_HEALTH,
  type HeroKind,
  MAP,
  SKIP_STEPS,
  TILES,
  TRAPDOOR_REST,
  VENT,
} from "./dungeon.constants";
import type { Built, DungeonPuzzle, DungeonState, Hero } from "./dungeon.types";
import { apply, start } from "./dungeon.utils";
import { effectOf } from "./dungeon-effect.utils";
import { onBroken } from "./dungeon-floor.utils";
import { playStep } from "./dungeon-raid.utils";
import { fireWalls, linesFrom } from "./dungeon-walls.utils";

/** Row 3 is a straight corridor to the treasure and the throne; column 5 leads down from it. */
const ROW = 3 * MAP.cols;
const ABOVE = ROW - MAP.cols;
const BRANCH = [ROW + 5 + MAP.cols, ROW + 5 + 2 * MAP.cols];
const puzzle: DungeonPuzzle = {
  ...CLASSIC,
  level: "easy",
  grounds: range(TILES).map((cell) =>
    (cell >= ROW && cell < ROW + MAP.cols) || BRANCH.includes(cell) ? "floor" : "rock",
  ),
  entrance: ROW,
  treasure: ROW + MAP.cols - 2,
  throne: ROW + MAP.cols - 1,
  seed: 7,
};

const item = (kind: Building, change: Partial<Built> = {}): Built => ({
  kind,
  level: 1,
  health: 0,
  readyAt: 0,
  held: 0,
  ...change,
});
const hero = (change: Partial<Hero> = {}): Hero => ({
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
const raid = (
  heroes: readonly Hero[],
  things: Readonly<Record<number, Built>>,
  change: Partial<DungeonState> = {},
): DungeonState => ({
  ...start(puzzle),
  gold: 0,
  isWave: true,
  clock: 20,
  heroes,
  built: range(TILES).map((cell) => things[cell] ?? null),
  ...change,
});
const healths = ({ heroes }: DungeonState) => heroes.map(({ health }) => health);

describe("a ballista", () => {
  /** In the rock below the branch, so it looks up the column to the rock above the corridor. */
  const foot = ROW + 5 + 3 * MAP.cols;

  it("looks along the floor until rock, and never around the edge of the map", () => {
    expect(linesFrom(puzzle, foot).flat()).toEqual([BRANCH[1], BRANCH[0], ROW + 5]);
    expect(linesFrom(puzzle, ROW - 1).flat()).toEqual([ROW + MAP.cols - 1]);
    expect(linesFrom(puzzle, ROW + 4).flat()).toHaveLength(MAP.cols - 1);
  });

  it("hits everybody in its line, also behind a building, and nobody else", () => {
    const state = raid(
      [
        hero({ id: 1, at: ROW + 5 }),
        hero({ id: 2, at: BRANCH[1] as number }),
        hero({ id: 3, at: ROW + 4 }),
      ],
      { [foot]: item("ballista", { level: 2 }), [BRANCH[0] as number]: item("orc", { health: 5 }) },
    );

    expect(healths(fireWalls(state))).toEqual([
      100 - 2 * BALLISTA.damage,
      100 - 2 * BALLISTA.damage,
      100,
    ]);
  });

  it("chooses the line of the most urgent hero, and shoots every second step", () => {
    const grounds = puzzle.grounds.map((ground, cell) => (cell === foot + 1 ? "floor" : ground));
    const heroes = [hero({ id: 1, at: ROW + 5 }), hero({ id: 2, at: foot + 1, hasChest: true })];
    const first = fireWalls(raid(heroes, { [foot]: item("ballista") }, { grounds }));

    expect(healths(first)).toEqual([100, 100 - BALLISTA.damage]);
    expect(fireWalls({ ...first, clock: 21 }).heroes).toEqual(first.heroes);
    expect(healths(fireWalls({ ...first, clock: 22 }))[1]).toBe(100 - 2 * BALLISTA.damage);
  });

  it("waits without a target, and shows its line", () => {
    const state = raid([hero()], { [foot]: item("ballista") });

    expect(fireWalls(state)).toEqual(state);
    expect(effectOf(state, foot)?.tiles).toEqual([BRANCH[1], BRANCH[0], ROW + 5]);
    expect(effectOf(state, foot)?.text).toContain(`${BALLISTA.damage} damage every 2 steps`);
  });
});

describe("a flame vent", () => {
  const vent = ABOVE + 4;

  it("sets all heroes next to it on fire, then rests", () => {
    const state = raid(
      [hero({ id: 1, at: ROW + 3 }), hero({ id: 2, at: ROW + 5 }), hero({ id: 3, at: ROW + 6 })],
      { [vent]: item("vent", { level: 3 }) },
    );
    const lit = fireWalls(state);

    expect(lit.heroes.map(({ burning }) => burning)).toEqual([VENT.burning, VENT.burning, 0]);
    expect(lit.heroes[0]?.burnDamage).toBe(3 * VENT.damage);
    expect(effectOf(lit, vent)?.text).toContain(`Rests ${VENT.rest} more steps.`);

    const out = { ...lit, heroes: [hero()] };

    expect(fireWalls({ ...out, clock: 19 + VENT.rest }).heroes[0]?.burning).toBe(0);
    expect(fireWalls({ ...out, clock: 20 + VENT.rest }).heroes[0]?.burning).toBe(VENT.burning);
  });

  it("does not waste its fire on nobody", () => {
    const state = raid([hero({ at: ROW + 8 })], { [vent]: item("vent") });

    expect(fireWalls(state)).toEqual(state);
    expect(effectOf(state, vent)?.tiles).toEqual([ROW + 3, ROW + 4, ROW + 5]);
    expect(effectOf(state, vent)?.text).toContain("Ready.");
  });

  it("burns for as many steps as it says", () => {
    let state = raid([hero()], { [vent]: item("vent") });

    for (let step = 0; step < VENT.rest; step++) state = playStep(state);

    expect(healths(state)).toEqual([100 - VENT.burning * VENT.damage]);
  });
});

describe("a trapdoor", () => {
  const door = ROW + 5;

  it("sends a hero to the entrance once, and rests", () => {
    const fallen = playStep(raid([hero()], { [door]: item("trapdoor") }));

    expect(fallen.heroes[0]).toMatchObject({ at: puzzle.entrance, hasFallen: true });
    expect(effectOf(fallen, door)?.text).toContain(`Rests ${TRAPDOOR_REST[1]} more steps.`);

    const again = playStep(raid([hero({ hasFallen: true })], { [door]: item("trapdoor") }));

    expect(again.heroes[0]?.at).toBe(door);
    expect(effectOf(again, door)?.text).toContain("Ready.");
  });

  it("drops only one hero before it rests, sooner again at a higher level", () => {
    const state = raid([hero({ id: 1 }), hero({ id: 2 })], {
      [door]: item("trapdoor", { level: 3 }),
    });
    const next = playStep(state);

    expect(next.heroes.map(({ at }) => at)).toEqual([puzzle.entrance, door]);
    expect(next.built[door]?.readyAt).toBe(next.clock + (TRAPDOOR_REST[3] ?? 0));
  });

  it.each<[string, Partial<Hero>]>([
    ["a golem", { kind: "golem" }],
    ["a king", { kind: "king" }],
    ["who carries a chest", { hasChest: true, at: door + 1 }],
  ])("spares %s", (_name, change) => {
    const next = playStep(raid([hero(change)], { [door]: item("trapdoor") }));

    expect(next.heroes[0]).toMatchObject({ at: door, hasFallen: false });
  });

  it("ends the step of a fast hero", () => {
    const next = playStep(raid([hero({ kind: "thief" })], { [door]: item("trapdoor") }));

    expect(next.heroes[0]?.at).toBe(puzzle.entrance);
  });
});

describe("a door", () => {
  const door = ROW + 5;

  it("stops heroes until it is broken, then they walk on", () => {
    const state = raid([hero()], { [door]: item("door", { health: 2 }) });
    const once = playStep(state);

    expect(once.heroes[0]?.at).toBe(ROW + 4);
    expect(once.built[door]?.health).toBe(1);

    const broken = playStep(once);

    expect(broken.built[door]).toBeNull();
    expect(playStep(broken).heroes[0]?.at).toBe(door);
  });

  it("keeps its damage after a wave, and pays less back", () => {
    const health = DOOR_HEALTH / 2;
    const state = raid([hero({ health: 1 })], {
      [door]: item("door", { health: health + 1 }),
      [ROW + 4]: item("spikes"),
    });
    const after = playStep(state);

    expect(after.isWave).toBe(false);
    expect(after.built[door]?.health).toBe(health);
    expect(apply(after, { type: "remove", cell: door })?.gold).toBe(
      after.gold + Math.floor(COSTS.door / 4),
    );
    expect(effectOf(after, door)).toMatchObject({ tiles: [door], partners: [] });
  });
});

describe("a bomber", () => {
  const cell = ROW + 5;
  const bomber = (level = 1) => item("bomber", { level, health: 1 });

  it("hurts everybody beside it when it falls, and stays for a crypt", () => {
    const state = raid(
      [hero({ id: 1 }), hero({ id: 2, at: ROW + 3 }), hero({ id: 3, at: ROW + 6, stuck: 9 })],
      { [cell]: bomber(2) },
    );
    const next = playStep(state);
    const left = 100 - 2 * BLAST.damage;

    expect(healths(next)).toEqual([left, 100, left]);
    expect(next.built[cell]).toMatchObject({ kind: "bomber", health: 0 });
  });

  it("pays for whom it kills and returns the chest, also of the hero that is moving", () => {
    const next = playStep(
      raid(
        [
          hero({ id: 1, kind: "thief", health: 3, gold: 2 }),
          hero({ id: 2, health: 3, at: ROW + 6, hasChest: true, stuck: 9 }),
          hero({ id: 3, at: ROW + 1 }),
        ],
        { [cell]: bomber() },
        { chests: CHESTS - 1 },
      ),
    );

    expect(next.heroes.map(({ id }) => id)).toEqual([3]);
    expect(next.gold).toBe(3);
    expect(next.chests).toBe(CHESTS);
  });

  it("does not fight, and shows its blast", () => {
    const state = raid([hero({ stuck: 5 })], { [cell]: bomber() });

    expect(healths(playStep(state))).toEqual([100]);
    expect(effectOf(state, cell)?.tiles).toEqual([ROW + 4, ROW + 6, BRANCH[0]]);
    expect(effectOf(state, cell)?.text).toContain(`${BLAST.damage} damage`);
  });

  it("is only one of the things that can break", () => {
    const state = raid([hero()], { [cell]: item("goblin") });

    expect(onBroken(state, cell)).toBe(state);
  });
});

it("ends every wave, also with a door, tar, ice and trapdoors on the way", () => {
  const kinds: readonly HeroKind[] = ["warrior", "thief", "cleric", "knight", "golem", "king"];
  const state = raid(
    kinds.map((kind, id) => hero({ id, kind, at: ROW + 1, health: 40, fullHealth: 40 })),
    {
      [ROW + 2]: item("trapdoor", { level: 3 }),
      [ROW + 3]: item("tar", { level: 3 }),
      [ROW + 4]: item("trapdoor", { level: 3 }),
      [ROW + 6]: item("wizard", { level: 1, health: 12 }),
      [ROW + 7]: item("door", { level: 3, health: 3 * DOOR_HEALTH }),
      [ROW + 8]: item("tar", { level: 3 }),
      [ABOVE + 7]: item("vent"),
    },
  );
  const end = apply(state, { type: "finish" });

  expect(end && (end.beaten === 1 || end.life === 0 || end.chests === 0)).toBe(true);
  expect(end?.step).toBeLessThan(SKIP_STEPS);
});
