import { optionsText } from "@/arcade/options.utils";
import { decode, encode } from "@/test/dungeon-scenario-solver.utils";
import SOLUTIONS from "@/test/dungeon-solutions.json";
import { seededRandom } from "@/test/random.utils";
import { BUILDINGS, CHESTS, LIFE, MAP } from "./dungeon.constants";
import type { DungeonAction, DungeonPuzzle, DungeonState, Hero } from "./dungeon.types";
import {
  apply,
  beforeLastWave,
  isAction,
  isPuzzle,
  obstacle,
  outcome,
  start,
} from "./dungeon.utils";
import { autoPlay } from "./dungeon-create.utils";
import game from "./dungeon-master.game";
import { BUILDING_HINTS } from "./dungeon-names.constants";
import { SCENARIOS } from "./dungeon-scenarios.constants";
import { goalText, hasFailed, puzzleOf } from "./dungeon-scenarios.utils";
import { waveCount, waveOf } from "./dungeon-waves.utils";

const IDS = Object.keys(SCENARIOS);
const solutions: Readonly<Record<string, string>> = SOLUTIONS;
const puzzleFor = (id: string) => puzzleOf(id) as DungeonPuzzle;
const optionsFor = (scenario: string) => ({
  level: "hard",
  length: "endless",
  master: "warlord",
  shape: "fork",
  scenario,
});
const hero = (change: Partial<Hero>): Hero => ({
  id: 1,
  kind: "thief",
  health: 99,
  fullHealth: 99,
  gold: 1,
  at: 0,
  stuck: 0,
  isFrozen: false,
  thawedAt: 0,
  burning: 0,
  burnDamage: 0,
  hasChest: false,
  hasFallen: false,
  ...change,
});

describe.each(IDS)("the scenario %s", (id) => {
  const scenario = SCENARIOS[id];
  const puzzle = puzzleFor(id);

  it("is a complete mountain that survives storage, and ignores the other settings", () => {
    const made = game.create(optionsFor(id), seededRandom(1), 1);

    expect(scenario?.map).toHaveLength(MAP.rows);
    expect(scenario?.map.every((row) => row.length === MAP.cols)).toBe(true);
    expect(made).toEqual(puzzle);
    expect(isPuzzle(JSON.parse(JSON.stringify(made)))).toBe(true);
    expect(isPuzzle({ ...puzzle, grounds: [...puzzle.grounds].reverse() })).toBe(false);
    expect(isPuzzle({ ...puzzle, level: "x" })).toBe(false);
  });

  it("has a title for the history, and texts that fit the panel", () => {
    expect(optionsText(game, optionsFor(id))).toBe(scenario?.title);
    expect(scenario?.idea.length).toBeLessThanOrEqual(150);
    expect(scenario && goalText(scenario).length).toBeLessThanOrEqual(32);
  });

  it("can be won: `npm run scenarios -- --write` searches again after a change", () => {
    const actions = decode(solutions[id] ?? "");
    let state: DungeonState | null = start(puzzle);

    for (const action of actions) state = state && apply(state, action);

    expect(actions.every(isAction)).toBe(true);
    expect(state && outcome(state)).toBe("won");
    expect(state?.beaten).toBe(scenario?.waves.length);
  });
});

describe("a scenario", () => {
  it("is not won by the simple plan of the game from the third one on", () => {
    for (const id of IDS.slice(2)) expect(outcome(autoPlay(puzzleFor(id)).end)).toBe("lost");
  });

  it("has its own waves, gold and buildings", () => {
    const state = start(puzzleFor("smoke-and-steel"));
    const cell = 1 * MAP.cols + 2;

    expect(state.gold).toBe(SCENARIOS["smoke-and-steel"]?.gold);
    expect(waveCount(state)).toBe(7);
    expect(waveOf(state, 0)).toMatchObject([{ kind: "warrior", count: 4 }]);
    expect(waveOf(state, 7)).toEqual([]);
    expect(obstacle(state, { type: "build", kind: "orc", cell })).toBe("forbidden");
    expect(obstacle(state, { type: "build", kind: "spikes", cell })).toBeNull();
  });

  it("allows no more buildings than its limit, but improving", () => {
    let state: DungeonState = { ...start(puzzleFor("two-roads")), gold: 500 };
    const free = state.grounds.flatMap((ground, cell) => (ground === "floor" ? [cell] : []));

    for (const cell of free.slice(2, 9)) {
      state = apply(state, { type: "build", kind: "spikes", cell }) ?? state;
    }

    expect(state.built.filter(Boolean)).toHaveLength(7);
    expect(obstacle(state, { type: "build", kind: "spikes", cell: free[9] ?? 0 })).toBe("limit");
    expect(obstacle(state, { type: "improve", cell: free[2] ?? 0 })).toBeNull();
  });

  it("is never endless, whatever length is chosen", () => {
    expect(game.isEndless?.(optionsFor("two-roads"))).toBe(false);
    expect(game.canRetry?.(optionsFor("two-roads"))).toBe(true);
    expect(game.isEndless?.(optionsFor("none"))).toBe(true);
  });

  it("is unknown to the rules under another name", () => {
    expect(puzzleOf("constructor")).toBeNull();
    expect(isPuzzle({ ...puzzleFor("two-roads"), scenario: "constructor" })).toBe(false);
  });
});

describe("a goal", () => {
  const chests = start(puzzleFor("long-hall"));
  const life = start(puzzleFor("smoke-and-steel"));

  it("is missed when a chest leaves, but not while a thief still carries it", () => {
    const inside = { ...chests, chests: CHESTS - 1, heroes: [hero({ hasChest: true })] };
    const gone = { ...inside, heroes: [] };

    expect(hasFailed(inside)).toBe(false);
    expect(outcome(gone)).toBe("lost");
    expect(game.headline?.(gone)).toBe("A chest is gone: goal missed");
  });

  it("is missed with the first life", () => {
    const hurt = { ...life, life: LIFE - 1 };

    expect(outcome(hurt)).toBe("lost");
    expect(game.headline?.(hurt)).toBe("They got to you: goal missed");
    expect(outcome({ ...start(puzzleFor("two-roads")), life: 1 })).toBeNull();
  });

  it("lets a lost round be tried again from before the wave that missed it", () => {
    const puzzle = puzzleFor("long-hall");
    const actions: DungeonAction[] = [{ type: "open" }, { type: "finish" }];
    const lost = actions.reduce<DungeonState>(
      (state, a) => apply(state, a) ?? state,
      start(puzzle),
    );

    expect(outcome(lost)).toBe("lost");
    expect(game.headline?.(lost)).toBe("A chest is gone: goal missed");
    expect(beforeLastWave(actions, puzzle)).toEqual([]);
  });
});

it("writes solutions that read the same again", () => {
  const actions: DungeonAction[] = [
    { type: "build", cell: 0, kind: "orc" },
    { type: "open" },
    { type: "step" },
    { type: "step" },
    { type: "bolt", cell: 12 },
  ];

  expect(encode(actions)).toBe("b0:orc o .2 l12");
  expect(decode(encode(actions))).toEqual(actions);
});

it("introduces nearly every building once", () => {
  const used = new Set(IDS.flatMap((id) => SCENARIOS[id]?.allowed ?? []));

  // The gold chest works against the idea of most scenarios.
  expect(BUILDINGS.filter((kind) => !used.has(kind))).toEqual(["decoy"]);
  expect(Object.keys(BUILDING_HINTS)).toHaveLength(BUILDINGS.length);
});
