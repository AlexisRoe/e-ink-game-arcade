import { seededRandom } from "@/test/random.utils";
import {
  BAITERS,
  BOMBS,
  type Command,
  FOE_POINTS,
  GROUND,
  PEOPLE,
  PEOPLE_POINTS,
  SHIELD_STEPS,
  SHIPS,
  WAVES,
  WORLD,
} from "./defender.constants";
import type { DefenderState, Foe, Person, Shot } from "./defender.types";
import { apply, create, isPuzzle, outcome, start } from "./defender.utils";
import { autoPilot } from "./defender-pilot.utils";
import { distance, isInView, wrap } from "./defender-world.utils";

const puzzle = create("easy", false, seededRandom(1));
const foe = (change: Partial<Foe>): Foe => ({
  id: 900,
  kind: "pod",
  x: 24,
  y: 0,
  cargo: null,
  ...change,
});
const person = (change: Partial<Person>): Person => ({
  id: 800,
  x: 20,
  y: GROUND,
  status: "ground",
  fallen: 0,
  ...change,
});
const shot = (change: Partial<Shot>): Shot => ({
  id: 700,
  x: 5,
  y: 4,
  dx: 0,
  dy: 0,
  life: 9,
  ...change,
});
/** A quiet world: a pod far away keeps the wave going. */
const world = (change: Partial<DefenderState> = {}): DefenderState => ({
  ...start(puzzle),
  foes: [foe({})],
  people: [person({})],
  reserve: [],
  ...change,
});
const play = (state: DefenderState, ...commands: Command[]) =>
  commands.reduce((now, command) => {
    const next = apply(now, command);

    if (!next) throw new Error(`illegal: ${command}`);

    return next;
  }, state);

describe("Defender", () => {
  it("is a ring", () => {
    expect(wrap(-1)).toBe(WORLD.cols - 1);
    expect(distance(1, WORLD.cols - 1)).toBe(-2);
    const last = { ...world().ship, x: WORLD.cols - 1 };
    expect(play(world({ ship: last }), "wait").ship.x).toBe(0);
  });

  it("always flies to the right, slower or faster", () => {
    expect(play(world(), "wait", "wait").ship).toMatchObject({ x: 2, speed: 1 });
    const fast = play(world(), "faster", "faster");
    expect(fast.ship).toMatchObject({ x: 4, speed: 2 });
    expect(play(fast, "slower", "slower").ship).toMatchObject({ x: 6, speed: 1 });
  });

  it("only meets enemies that come in from the right", () => {
    for (let seed = 1; seed <= 20; seed++) {
      let state = start(create("hard", false, seededRandom(seed)));

      for (let step = 0; step < 300 && !outcome(state); step++) {
        const before = new Map(state.foes.map(({ id, x }) => [id, distance(state.ship.x, x)]));
        state = play(state, "wait");

        for (const { id, x } of state.foes) {
          const was = before.get(id);
          const now = distance(state.ship.x, x);

          // Nothing gets closer from behind, and nothing new appears there.
          if (now < 0 && isInView(state.ship.x, x)) expect(was).toBeGreaterThanOrEqual(now);
        }
      }
    }
  });

  it("stays between the top and the ground", () => {
    expect(play(world(), "up", "up", "up", "up", "up", "up").ship.y).toBe(0);
    expect(play(world(), "down", "down", "down", "down", "down", "down").ship.y).toBe(GROUND);
  });

  it("hits only the first enemy in front of it", () => {
    const foes = [
      foe({ id: 1, kind: "bomber", x: 6, y: 4 }),
      foe({ id: 2, kind: "bomber", x: 4, y: 4 }),
      foe({ id: 3, kind: "bomber", x: wrap(-3), y: 4 }),
    ];
    const after = play(world({ foes }), "fire");

    expect(after.foes.map(({ id }) => id)).toEqual([1, 3]);
    expect(after.points).toBe(FOE_POINTS.bomber);
    expect(after.beam?.length).toBe(4);
  });

  it("sets swarmers free from a pod that is shot, but not from a bombed one", () => {
    const state = world({ foes: [foe({ id: 1, x: 5, y: 4 }), foe({})] });

    expect(play(state, "fire").foes.filter(({ kind }) => kind === "swarmer")).toHaveLength(3);

    const bombed = play(state, "bomb");
    expect(bombed.foes.map(({ id }) => id)).toEqual([900]);
    expect(bombed.bombs).toBe(BOMBS - 1);
    expect(apply({ ...state, bombs: 0 }, "bomb")).toBeNull();
  });

  it("loses a ship to a mine on its way, and is safe behind the shield", () => {
    const state = world({ shots: [shot({ x: 1 })], ship: { ...world().ship, speed: 2 } });
    const hit = play(state, "wait");

    expect(hit).toMatchObject({ ships: SHIPS - 1, news: "crash" });
    expect(hit.ship).toMatchObject({ x: 1, speed: 1, shield: SHIELD_STEPS });
    expect(play({ ...hit, shots: [shot({ x: 2 })] }, "wait").ships).toBe(SHIPS - 1);
    expect(outcome(play({ ...state, ships: 1 }, "wait"))).toBe("lost");
  });

  it("carries people away and turns into a mutant at the top", () => {
    // Far enough ahead that the ship does not get there in time.
    let state = world({
      foes: [foe({ kind: "lander", x: 40, y: GROUND - 1 })],
      people: [person({ x: 40 })],
    });
    const seen = new Set<string>();

    for (let step = 0; step < 60 && state.people.length > 0; step++) {
      state = play(state, "wait");
      seen.add(state.people[0]?.status ?? "gone");
    }

    expect([...seen]).toEqual(["ground", "carried", "gone"]);
    expect(state.foes[0]?.kind).toBe("mutant");
  });

  it("lets a person fall when its lander is shot, catches it and brings it home", () => {
    const state = world({
      foes: [foe({ id: 1, kind: "lander", x: 4, y: 4, cargo: 800 }), foe({})],
      people: [person({ x: 4, y: 4, status: "carried" })],
    });
    const falling = play(state, "fire");
    expect(falling.people[0]).toMatchObject({ status: "falling", y: 5 });

    // Diving at once meets the person on its way down.
    const caught = play(falling, "down", "down", "down");
    expect(caught).toMatchObject({ news: "caught" });
    expect(caught.people[0]?.status).toBe("aboard");

    const home = play(caught, "down");
    expect(home.people[0]).toMatchObject({ status: "ground", y: GROUND });
    expect(home.points - falling.points).toBe(PEOPLE_POINTS.caught + PEOPLE_POINTS.broughtHome);
  });

  it("only survives a short fall", () => {
    const fall = (y: number) =>
      play(world({ people: [person({ y, status: "falling" })] }), "wait", "wait", "wait", "wait");

    expect(fall(GROUND - 3).people).toHaveLength(1);
    expect(fall(GROUND - 4).people).toHaveLength(0);
  });

  it("turns every lander into a mutant when nobody is left", () => {
    const state = play(world({ people: [], foes: [foe({ kind: "lander" })] }), "wait");

    expect(state).toMatchObject({ news: "planet" });
    expect(state.foes[0]?.kind).toBe("mutant");
  });

  it("sends baiters when a wave takes too long", () => {
    const state = play(world({ waveStep: BAITERS.from - 1 }), "wait");

    expect(state.foes.some(({ kind }) => kind === "baiter")).toBe(true);
  });

  it("gives an extra ship and bomb every 10,000 points", () => {
    const state = world({ points: 9_900, foes: [foe({ id: 1, x: 5, y: 4 }), foe({})] });

    expect(play(state, "fire")).toMatchObject({ ships: SHIPS + 1, bombs: BOMBS + 1 });
  });

  it("ends after the last wave, but settles the planet again in an endless round", () => {
    const last = world({ wave: WAVES - 1, foes: [] });
    expect(outcome(play(last, "wait"))).toBe("won");

    const endless = play({ ...last, isEndless: true }, "wait");
    expect(outcome(endless)).toBeNull();
    expect(endless.people).toHaveLength(PEOPLE);
    expect(endless.foes.length).toBeGreaterThan(0);
  });

  it("replays exactly the same way", () => {
    const { actions, end } = autoPilot(puzzle);

    expect(play(start(puzzle), ...actions)).toEqual(end);
  });

  it.each(["easy", "normal", "hard"] as const)("can be won at level %s", (level) => {
    const ends = Array.from({ length: 10 }, (_, seed) =>
      outcome(autoPilot(create(level, false, seededRandom(seed + 1))).end),
    );

    expect(ends).toContain("won");
  });

  it("rejects broken worlds", () => {
    expect(isPuzzle({ ...puzzle, hills: [1, 2] })).toBe(false);
    expect(isPuzzle({ ...puzzle, seed: -1 })).toBe(false);
    expect(isPuzzle({ ...puzzle, level: "x" })).toBe(false);
  });
});
