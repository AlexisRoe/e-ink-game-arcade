import { CLASSIC } from "@/test/dungeon.utils";
import { range } from "@/utils/grid.utils";
import {
  ALTAR,
  BOSSES,
  type Building,
  FIGHTERS,
  LIFE,
  MAP,
  MINION_HEALTH,
  PRISON,
  TILES,
  WORKSHOP_DAMAGE,
} from "./dungeon.constants";
import type { DungeonAction, DungeonState, Hero } from "./dungeon.types";
import { apply, start } from "./dungeon.utils";
import { damageOf, hurt } from "./dungeon-damage.utils";
import { effectOf } from "./dungeon-effect.utils";
import { runRooms } from "./dungeon-rooms.utils";
import { canRansom, canTrade, ransomOf, sacrificeOf } from "./dungeon-support.utils";

/** Row 3 is a straight corridor to the treasure and the throne. */
const ROW = 3 * MAP.cols;
const ABOVE = ROW - MAP.cols;
const BELOW = ROW + MAP.cols;
const END = ROW + MAP.cols - 1;
/** Tile of the minion or trap in most tests, with a room right above it. */
const HERE = ROW + 5;
const ROOM = ABOVE + 5;

const empty: DungeonState = {
  ...start({
    ...CLASSIC,
    level: "easy",
    grounds: range(TILES).map((cell) => (cell >= ROW && cell <= END ? "floor" : "rock")),
    entrance: ROW,
    treasure: END - 1,
    throne: END,
    seed: 7,
  }),
  gold: 500,
};
const play = (state: DungeonState, action: DungeonAction): DungeonState => {
  const next = apply(state, action);

  if (!next) throw new Error(`illegal: ${JSON.stringify(action)}`);

  return next;
};
const withBuilt = (...items: [Building, number][]) =>
  items.reduce((state, [kind, cell]) => play(state, { type: "build", kind, cell }), empty);
const inWave = (state: DungeonState): DungeonState => ({ ...state, isWave: true, bolts: 0 });
const hero = (change: Partial<Hero> = {}): Hero => ({
  id: 1,
  kind: "warrior",
  health: 1,
  fullHealth: 10,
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
/** The state after these heroes have fallen at once. */
const afterFall = (state: DungeonState, ...heroes: Hero[]) =>
  hurt({ ...state, heroes }, heroes, 100, "master");
/** The state with this health of what is built on a tile. */
const withHealth = (state: DungeonState, cell: number, health: number): DungeonState => ({
  ...state,
  built: state.built.map((item, at) => (item && at === cell ? { ...item, health } : item)),
});

describe("a workshop", () => {
  it("makes traps close to it stronger, whatever their level, and several do not add up", () => {
    const one = withBuilt(["spikes", HERE], ["workshop", ROOM]);
    const two = play(one, { type: "build", kind: "workshop", cell: ROOM + 1 });
    const improved = play(two, { type: "improve", cell: HERE });

    expect(damageOf(one, HERE)).toBe(FIGHTERS.spikes.damage + WORKSHOP_DAMAGE);
    expect(damageOf(two, HERE)).toBe(damageOf(one, HERE));
    expect(damageOf(improved, HERE)).toBe(2 * FIGHTERS.spikes.damage + WORKSHOP_DAMAGE);
  });

  it("does nothing for minions, tar, and traps too far away", () => {
    const state = withBuilt(
      ["workshop", ROOM],
      ["orc", HERE],
      ["tar", HERE + 1],
      ["spikes", HERE + 3],
    );

    expect(damageOf(state, HERE)).toBe(FIGHTERS.orc.damage);
    expect(damageOf(state, HERE + 1)).toBe(0);
    expect(damageOf(state, HERE + 3)).toBe(FIGHTERS.spikes.damage);
  });

  it("is joined with the traps it helps, also in the rock", () => {
    const state = withBuilt(
      ["workshop", ROOM],
      ["spikes", HERE],
      ["orc", HERE + 1],
      ["crossbow", BELOW + 5],
    );

    expect(effectOf(state, ROOM)?.partners).toEqual([HERE, BELOW + 5]);
    expect(effectOf(state, ROOM)?.text).toContain("Helping 2 now.");
    expect(effectOf(state, BELOW + 5)?.text).toContain("Helped by: Workshop.");
  });
});

describe("a prison", () => {
  const prison = withBuilt(["prison", ROOM]);

  it("holds heroes that fall close to it, who leave gold but no remains", () => {
    const state = afterFall(prison, hero({ gold: 3 }));

    expect(state.built[ROOM]?.held).toBe(1);
    expect(state.gold).toBe(prison.gold + 3);
    expect(state.remains).toBe(0);
  });

  it("takes nobody when it is full, or who falls too far away", () => {
    const crowd = range(PRISON.most + 1).map((id) => hero({ id }));
    const full = afterFall(prison, ...crowd);
    const far = afterFall(prison, hero({ at: HERE + 3 }));

    expect(full.built[ROOM]?.held).toBe(PRISON.most);
    expect(full.remains).toBe(1);
    expect(far.built[ROOM]?.held).toBe(0);
    expect(far.remains).toBe(1);
  });

  it("fills the next prison when the closest is full", () => {
    const two = play(prison, { type: "build", kind: "prison", cell: BELOW + 7 });
    const state = afterFall(two, ...range(PRISON.most + 1).map((id) => hero({ id })));

    expect(state.built[ROOM]?.held).toBe(PRISON.most);
    expect(state.built[BELOW + 7]?.held).toBe(1);
  });

  it.each(BOSSES)("cannot hold a %s", (kind) => {
    const state = afterFall(prison, hero({ kind }));

    expect(state.built[ROOM]?.held).toBe(0);
    expect(state.remains).toBe(1);
  });

  it("sells all prisoners for gold", () => {
    const state = afterFall(prison, hero(), hero({ id: 2 }));
    const sold = play(state, { type: "ransom", cell: ROOM });

    expect(ransomOf(state, ROOM)).toBe(2 * PRISON.ransom);
    expect(sold.gold).toBe(state.gold + 2 * PRISON.ransom);
    expect(sold.built[ROOM]?.held).toBe(0);
    expect(canRansom(sold, ROOM)).toBe(false);
    expect(apply(sold, { type: "ransom", cell: ROOM })).toBeNull();
    expect(apply(sold, { type: "ransom", cell: HERE })).toBeNull();
  });

  it("trades two prisoners for a life, but never above the full life", () => {
    const one = { ...afterFall(prison, hero()), life: LIFE - 1 };
    const two = { ...afterFall(prison, hero(), hero({ id: 2 })), life: LIFE - 1 };
    const traded = play(two, { type: "trade", cell: ROOM });

    expect(traded.life).toBe(LIFE);
    expect(traded.built[ROOM]?.held).toBe(0);
    expect(canTrade(one, ROOM)).toBe(false);
    expect(apply(one, { type: "trade", cell: ROOM })).toBeNull();
    expect(canTrade({ ...two, life: LIFE }, ROOM)).toBe(false);
    expect(apply({ ...two, life: LIFE }, { type: "trade", cell: ROOM })).toBeNull();
  });

  it("releases nobody during a wave, and says so", () => {
    const held = { ...afterFall(prison, hero(), hero({ id: 2 })), life: LIFE - 1 };
    const state = inWave(held);

    expect(canRansom(held, ROOM) && canTrade(held, ROOM)).toBe(true);
    expect(canRansom(state, ROOM) || canTrade(state, ROOM)).toBe(false);
    expect(apply(state, { type: "ransom", cell: ROOM })).toBeNull();
    expect(apply(state, { type: "trade", cell: ROOM })).toBeNull();
    expect(effectOf(state, ROOM)?.text).toContain("Nobody is released during a wave.");
  });

  it("loses its prisoners when it is removed", () => {
    const state = afterFall(prison, hero());
    const removed = play(state, { type: "remove", cell: ROOM });
    const rebuilt = play(removed, { type: "build", kind: "prison", cell: ROOM });

    expect(rebuilt.built[ROOM]?.held).toBe(0);
  });

  it("tells how many it holds, and also takes heroes at the entrance", () => {
    const state = afterFall(withBuilt(["prison", ABOVE + 1]), hero({ at: ROW }));

    expect(effectOf(state, ABOVE + 1)?.tiles).toContain(ROW);
    expect(effectOf(state, ABOVE + 1)?.text).toContain("Holds 1 of 2 heroes.");
  });
});

describe("an altar", () => {
  const calm = withBuilt(["altar", ROOM], ["goblin", HERE], ["goblin", HERE + 1]);
  const state = inWave(calm);
  const SACRIFICE: DungeonAction = { type: "sacrifice", cell: HERE };

  it("takes a minion for lightning per level, and then rests", () => {
    const improved = play(state, { type: "improve", cell: HERE });
    const after = play(improved, SACRIFICE);
    const next: DungeonAction = { type: "sacrifice", cell: HERE + 1 };

    expect(sacrificeOf(improved, HERE)).toBe(2 * ALTAR.bolts);
    expect(after.bolts).toBe(2 * ALTAR.bolts);
    expect(after.built[HERE]).toBeNull();
    expect(apply(after, next)).toBeNull();
    expect(apply({ ...after, clock: after.clock + ALTAR.rest }, next)).not.toBeNull();
  });

  it("only works during a wave, on minions close to it", () => {
    const others = inWave(withBuilt(["altar", ROOM], ["spikes", HERE], ["goblin", HERE + 3]));

    expect(apply(calm, SACRIFICE)).toBeNull();
    expect(apply(others, SACRIFICE)).toBeNull();
    expect(apply(others, { type: "sacrifice", cell: HERE + 3 })).toBeNull();
    expect(apply(others, { type: "sacrifice", cell: ROOM })).toBeNull();
  });

  it("refuses the fallen and the badly wounded", () => {
    const half = Math.ceil(MINION_HEALTH.goblin * ALTAR.health);

    expect(sacrificeOf(withHealth(state, HERE, half), HERE)).toBe(ALTAR.bolts);
    expect(sacrificeOf(withHealth(state, HERE, half - 1), HERE)).toBe(0);
    expect(sacrificeOf(withHealth(state, HERE, 0), HERE)).toBe(0);
  });

  it("leaves nothing for a crypt to revive", () => {
    const crypt = play(state, { type: "build", kind: "crypt", cell: BELOW + 5 });
    const after = runRooms(play(crypt, SACRIFICE));

    expect(after.built[HERE]).toBeNull();
    expect(after.built[BELOW + 5]?.readyAt).toBe(0);
  });

  it("does not let a bomber explode", () => {
    const enemy = hero({ at: HERE - 1, health: 5 });
    const bomber = inWave(withBuilt(["altar", ROOM], ["bomber", HERE]));

    expect(play({ ...bomber, heroes: [enemy] }, SACRIFICE).heroes).toEqual([enemy]);
  });

  it("gives lightning to a necromancer, too", () => {
    expect(play({ ...state, master: "necromancer" }, SACRIFICE).bolts).toBe(ALTAR.bolts);
  });

  it("marks the minions in reach, but is no help for them", () => {
    expect(effectOf(state, ROOM)?.partners).toEqual([HERE, HERE + 1]);
    expect(effectOf(state, ROOM)?.text).toContain("Ready.");
    expect(effectOf(play(state, SACRIFICE), ROOM)?.text).toContain(
      `Rests ${ALTAR.rest} more steps.`,
    );
    expect(effectOf(state, HERE)?.partners).toEqual([]);
  });
});
