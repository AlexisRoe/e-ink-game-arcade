// Writes scripts/screenshot-scenes.json: repeatable rounds of every game for `npm run screenshots`.
// The rounds come from the test helpers, loaded through Vite.
// Usage: node scripts/make-scenes.mjs
import { writeFileSync } from "node:fs";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
const { WINS, almostWon } = await server.ssrLoadModule("/src/test/games.utils.ts");

const SCREEN = { width: 1280, height: 800 };
const LIGHT = { undo: true, theme: "light", lastName: "ALEX" };

/** Storage with one round of a game after the first `count` actions (negative: without the last). */
const storageOf = (id, count, seed, settings = LIGHT) => {
  const { saved } = almostWon(id, seed);
  const actions = saved.actions.slice(0, count);

  return {
    [`arcade_game_${id}_v1`]: { ...saved, actions },
    arcade_active_v1: id,
    arcade_settings_v1: { options: {}, ...settings },
  };
};
const scene = (name, storage, steps = []) => ({ name, ...SCREEN, storage, steps });
const entry = (n, game, setup, result, moves, playedMs, score = null) => ({
  n,
  name: n % 2 ? "ALEX" : "MIA",
  game,
  setup,
  result,
  score,
  moves,
  playedMs,
  end: 1797750000000 + n * 5_400_000,
});
const HISTORY = [
  entry(1, "minesweeper", "9 × 9, 10 mines", "lost", 14, 95_000),
  entry(2, "sonar", "With marks", "won", 9, 141_000, 120),
  entry(3, "turncoat", "7 pieces", "won", 6, 210_000),
  entry(4, "tic-tac-toe", "Tablet, medium", "draw", 5, 32_000),
  entry(5, "watershed", "", "won", 4, 185_000),
  entry(6, "bridges", "15 islands", "won", 31, 420_000),
];
const watershed = WINS.watershed(4);
const stones = watershed.actions.findIndex(({ type }) => type === "rain");

/**
 * Dungeon Master in the middle of the sixth wave of its last scenario, played with the stored
 * solution. A scenario never changes by chance, so neither do the pictures.
 */
const SCENARIO = "kings-visit";
const { decode } = await server.ssrLoadModule("/src/test/dungeon-scenario-solver.utils.ts");
const { puzzleOf } = await server.ssrLoadModule(
  "/src/games/dungeon-master/dungeon-scenarios.utils.ts",
);
const { apply, start } = await server.ssrLoadModule("/src/games/dungeon-master/dungeon.utils.ts");
const { default: solutions } = await server.ssrLoadModule("/src/test/dungeon-solutions.json");

/** The scenario after the first actions of its solution, as soon as `isReached` says so. */
const dungeonAt = (isReached) => {
  const puzzle = puzzleOf(SCENARIO);
  const actions = [];
  let state = start(puzzle);

  for (const action of decode(solutions[SCENARIO])) {
    if (isReached(state)) break;

    state = apply(state, action);
    actions.push(action);
  }

  return {
    state,
    storage: {
      "arcade_game_dungeon-master_v1": {
        options: { level: "easy", scenario: SCENARIO },
        puzzle,
        actions,
        playedMs: 0,
        status: "playing",
        entry: null,
      },
      arcade_active_v1: "dungeon-master",
      arcade_settings_v1: { options: {}, ...LIGHT },
    },
  };
};
const { storage: dungeon } = dungeonAt(({ beaten, heroes }) => beaten === 5 && heroes.length > 6);
const plan = dungeonAt(({ beaten, isWave }) => beaten === 6 && !isWave);
const kitchen = plan.state.built.findIndex((item) => item?.kind === "kitchen");

/** Tally in the middle of a round, with every kind of mark. */
const tally = storageOf("tally", 4, 4);
const { puzzle: grid, actions: found } = tally.arcade_game_tally_v1;
const free = [...Array(36).keys()].filter(
  (cell) => !grid.tokens.includes(cell) && !grid.given.includes(cell),
);
tally.arcade_game_tally_v1.actions = [
  ...found,
  ...free.slice(0, 6).map((cell) => ({ type: "free", cell })),
  ...free.slice(-2).map((cell) => ({ type: "unsure", cell })),
];

/** Beamline at a late stage, planned and lit. */
const { create: createBeamline } = await server.ssrLoadModule(
  "/src/games/beamline/beamline-create.utils.ts",
);
const { seededRandom } = await server.ssrLoadModule("/src/test/random.utils.ts");
const beamline = storageOf("beamline", 0, 1);
const beamGrid = createBeamline("journey", 18, seededRandom(8));
beamline.arcade_game_beamline_v1.puzzle = beamGrid;
beamline.arcade_game_beamline_v1.actions = [
  // One part is missing, so that the round goes on.
  ...beamGrid.solution.slice(0, -1).flatMap(({ cell, piece }) => {
    const tap = { type: "tap", cell, part: piece.replace(/-(up|down)$/, "") };

    return piece.endsWith("down") ? [tap, tap] : [tap];
  }),
  { type: "light" },
];

/** Tangram with three pieces of the cat in place, and another one selected. */
const tangram = storageOf("tangram", 0, 1);
tangram.arcade_game_tangram_v1.puzzle = { figure: "cat" };
tangram.arcade_game_tangram_v1.actions = Array.from({ length: 3 }, () => ({ type: "hint" }));

const scenes = [
  scene("start", { ...storageOf("sonar", 4), arcade_active_v1: null }),
  scene("beamline", beamline),
  scene("tangram", tangram, [
    {
      eval: `(() => {
        const box = document.querySelectorAll(".tangram .piece")[6].getBoundingClientRect();
        const at = { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
        document.querySelector(".tangram .table").dispatchEvent(new MouseEvent("click", { bubbles: true, ...at }));
      })()`,
    },
  ]),
  scene("tally", tally),
  scene("dungeon-master", dungeon),
  scene("dungeon-master-plan", plan.storage, [
    { click: "Rooms" },
    { eval: `document.querySelectorAll('.dungeon button')[${kitchen}].click()` },
  ]),
  scene("dungeon-master-help", dungeon, [{ click: "Help", wait: 400 }]),
  scene("watershed", storageOf("watershed", 2, 4)),
  scene("watershed-rain", storageOf("watershed", stones + 5, 4)),
  scene("secret-word", storageOf("secret-word", 3, 4), [
    { eval: "document.querySelectorAll('.secret-word .keys button')[6].click()" },
    { eval: "document.querySelectorAll('.secret-word .keys button')[24].click()" },
  ]),
  scene("lair", storageOf("lair", 9, 5)),
  scene("reversi", storageOf("reversi", 14, 3)),
  scene("mill", storageOf("mill", 13, 4)),
  scene("ideas", {}, [{ click: "Ideas", wait: 400 }]),
  scene("whodunit", storageOf("whodunit", 2, 5)),
  scene("target", storageOf("target", 7, 3)),
  scene("allotments", storageOf("allotments", 5, 4)),
  scene("harvest-king", storageOf("harvest-king", 3, 2)),
  scene("turncoat", storageOf("turncoat", 1, 5), [
    { eval: "document.querySelector('.turncoat button svg').parentElement.click()" },
  ]),
  scene("sonar", storageOf("sonar", 5)),
  scene("minesweeper", storageOf("minesweeper", 9, 6)),
  scene("blackout", storageOf("blackout", 1, 2)),
  scene("bridges", storageOf("bridges", 7, 3), [
    { eval: "document.querySelectorAll('.bridges button')[3].click()" },
  ]),
  scene("memory", storageOf("memory", 5, 2)),
  scene("tic-tac-toe", storageOf("tic-tac-toe", 4)),
  scene("dark", storageOf("bridges", 7, 3, { ...LIGHT, theme: "dark" })),
  scene("rules", storageOf("turncoat", 1, 5), [{ click: "Menu" }, { click: "Rules", wait: 400 }]),
  scene("history", { arcade_history_v1: HISTORY, arcade_settings_v1: LIGHT }, [
    { click: "History" },
  ]),
];

writeFileSync("scripts/screenshot-scenes.json", `${JSON.stringify(scenes, null, 2)}\n`);
await server.close();
