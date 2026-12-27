import { CLASSIC } from "@/test/dungeon.utils";
import { range, withItem } from "@/utils/grid.utils";
import { ARROWS, BLAST, type Building, MAP, MINION_HEALTH, TILES } from "./dungeon.constants";
import type { DungeonState, Hero } from "./dungeon.types";
import { apply, start } from "./dungeon.utils";
import { shootMinions } from "./dungeon-archers.utils";
import { fullHealth } from "./dungeon-rooms.utils";
import { waveOf } from "./dungeon-waves.utils";

/** Row 3 is a straight corridor, with a niche above one of its tiles. */
const ROW = 3 * MAP.cols;
const END = ROW + MAP.cols - 1;
const HERE = ROW + 5;
const NICHE = HERE + 1 - MAP.cols;

const empty = start({
  ...CLASSIC,
  level: "easy",
  grounds: range(TILES).map((cell) =>
    (cell >= ROW && cell <= END) || cell === NICHE ? "floor" : "rock",
  ),
  entrance: ROW,
  treasure: END - 1,
  throne: END,
  seed: 7,
});
const archer = (change: Partial<Hero> = {}): Hero => ({
  id: 1,
  kind: "archer",
  health: 100,
  fullHealth: 100,
  gold: 1,
  at: HERE,
  stuck: 0,
  isFrozen: false,
  thawedAt: 0,
  burning: 0,
  burnDamage: 0,
  hasChest: false,
  hasFallen: false,
  ...change,
});
/** Buildings of the first level, and heroes. */
const raid = (items: readonly [Building, number][], ...heroes: Hero[]): DungeonState => ({
  ...empty,
  isWave: true,
  heroes,
  built: items.reduce<DungeonState["built"]>(
    (built, [kind, cell]) =>
      withItem(built, cell, {
        kind,
        level: 1,
        health: fullHealth({ kind, level: 1 }, "classic"),
        readyAt: 0,
        held: 0,
      }),
    empty.built,
  ),
});

describe("an archer", () => {
  it("shoots a minion beside the way, and walks on", () => {
    const state = apply(raid([["wizard", NICHE]], archer()), { type: "step" });

    expect(state?.built[NICHE]?.health).toBe(MINION_HEALTH.wizard - ARROWS.damage);
    expect(state?.heroes[0]?.at).toBe(HERE + 1);
  });

  it("aims at the closest minion, and not farther than its arrows fly", () => {
    const state = shootMinions(
      raid(
        [
          ["orc", HERE + 2],
          ["orc", NICHE],
        ],
        archer(),
      ),
    );
    const far = raid([["orc", HERE + 3]], archer());

    expect(state.built[NICHE]?.health).toBe(MINION_HEALTH.orc - ARROWS.damage);
    expect(state.built[HERE + 2]?.health).toBe(MINION_HEALTH.orc);
    expect(shootMinions(far)).toEqual(far);
  });

  it("spares doors, gold chests and the fallen", () => {
    const state = raid(
      [
        ["door", HERE + 1],
        ["decoy", NICHE],
      ],
      archer(),
    );
    const fallen = raid([["orc", NICHE]], archer());
    const built = fallen.built.map((item) => item && { ...item, health: 0 });

    expect(shootMinions(state)).toEqual(state);
    expect(shootMinions({ ...fallen, built }).built).toEqual(built);
  });

  it("does not shoot while it is stuck, and nobody else shoots", () => {
    const items: [Building, number][] = [["orc", NICHE]];

    for (const hero of [archer({ stuck: 1 }), archer({ kind: "warrior" })]) {
      const state = raid(items, hero);

      expect(shootMinions(state)).toEqual(state);
    }
  });

  it("lets a bomber explode, also in the face of the next archer", () => {
    const heroes = range(3).map((id) => archer({ id, health: BLAST.damage }));
    const state = shootMinions(raid([["bomber", HERE + 1]], ...heroes));

    expect(state.built[HERE + 1]?.health).toBe(0);
    expect(state.heroes).toHaveLength(0);
  });

  it("comes in some waves, but not in the first ones", () => {
    const has = (index: number) =>
      range(60).filter((seed) =>
        waveOf({ level: "easy", length: "12", seed }, index).some(({ kind }) => kind === "archer"),
      ).length;

    expect([0, 1, 2].map(has)).toEqual([0, 0, 0]);
    expect(has(5)).toBeGreaterThan(5);
    expect(has(5)).toBeLessThan(50);
  });
});
