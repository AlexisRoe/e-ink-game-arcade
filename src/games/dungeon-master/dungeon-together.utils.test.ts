import { CLASSIC } from "@/test/dungeon.utils";
import { range } from "@/utils/grid.utils";
import { type Building, MAP, PRISON, TILES } from "./dungeon.constants";
import type { DungeonState, Hero } from "./dungeon.types";
import { apply, start } from "./dungeon.utils";
import { onBroken } from "./dungeon-floor.utils";

/** Row 3 is a straight corridor to the treasure and the throne. */
const ROW = 3 * MAP.cols;
const END = ROW + MAP.cols - 1;
const BOMBER = ROW + 5;

/** A corridor with a bomber and a prison beside it. */
const dungeon = (
  [
    ["bomber", BOMBER],
    ["prison", BOMBER - MAP.cols],
  ] as [Building, number][]
).reduce<DungeonState>(
  (state, [kind, cell]) => apply(state, { type: "build", kind, cell }) as DungeonState,
  {
    ...start({
      ...CLASSIC,
      level: "easy",
      grounds: range(TILES).map((cell) => (cell >= ROW && cell <= END ? "floor" : "rock")),
      entrance: ROW,
      treasure: END - 1,
      throne: END,
      seed: 7,
    }),
    gold: 100,
  },
);

const hero = (id: number, kind: Hero["kind"], health: number, more: Partial<Hero> = {}): Hero => ({
  id,
  kind,
  health,
  fullHealth: 50,
  gold: 2,
  at: BOMBER - 1,
  stuck: 0,
  isFrozen: false,
  thawedAt: 0,
  burning: 0,
  burnDamage: 0,
  hasChest: false,
  hasFallen: false,
  ...more,
});

/** The dungeon after the bomber has fallen among these heroes. */
const blast = (...heroes: Hero[]) => onBroken({ ...dungeon, heroes, chests: 4 }, BOMBER);

describe("a blast beside a king and a prison", () => {
  it("hits the guard twice, spares the king, and captures the guard with his chest returned", () => {
    const after = blast(hero(1, "warrior", 10, { hasChest: true }), hero(2, "king", 50));

    expect(after.heroes).toMatchObject([{ id: 2, health: 50 }]);
    expect(after.built[BOMBER - MAP.cols]?.held).toBe(1);
    expect(after).toMatchObject({ chests: 5, remains: 0, gold: dungeon.gold + 2 });
  });

  it("captures no boss, and who finds no room leaves remains", () => {
    const crowd = range(PRISON.most + 1).map((i) => hero(i + 2, "thief", 1));
    const after = blast(hero(1, "golem", 1), ...crowd);

    expect(after.heroes).toHaveLength(0);
    expect(after.built[BOMBER - MAP.cols]?.held).toBe(PRISON.most);
    expect(after.remains).toBe(2);
  });
});
