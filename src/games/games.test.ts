import { GAME_IDS } from "@/arcade/catalog.constants";
import { loadGame } from "@/arcade/game-loader.utils";
import { cleanOptions, optionsText } from "@/arcade/options.utils";
import { GAMES, playAll, WINS } from "@/test/games.utils";
import { seededRandom } from "@/test/random.utils";

/** Puzzles tried per game. */
const SEEDS = Array.from({ length: 60 }, (_, seed) => seed + 1);

/** Time to win all of them in milliseconds; whole rounds of Dungeon Master take a while. */
const WINS_TIMEOUT_MS = 30_000;

describe.each(GAME_IDS)("contract of %s", (id) => {
  const game = GAMES[id];

  it("is what the loader returns", async () => {
    expect(await loadGame(id)).toBe(game);
  });

  it("makes valid puzzles for every choice that survive storage", () => {
    const [field] = game.options;

    for (const choice of field?.choices ?? [{ value: "" }]) {
      const options = cleanOptions(game, field ? { [field.id]: choice.value } : {});
      const puzzle = game.create(options, seededRandom(7), 1);

      expect(game.isPuzzle(JSON.parse(JSON.stringify(puzzle)))).toBe(true);
      expect(game.outcome(game.start(puzzle))).toBeNull();
      expect(optionsText(game, options)).toContain(
        field?.choices.find(({ value }) => value === choice.value)?.label ?? "",
      );
    }
  });

  it(
    "can be won with well-formed actions, and is over then",
    () => {
      for (const seed of id === "sonar" ? [1] : SEEDS) {
        const { puzzle, actions } = WINS[id](seed);
        const { state, played } = playAll(game, puzzle, actions);

        expect(game.outcome(state)).toBe("won");
        expect(played.every(game.isAction)).toBe(true);
        expect(game.moves(state)).toBeGreaterThan(0);
        expect(game.apply(state, played.at(-1))).toBeNull();
      }
    },
    WINS_TIMEOUT_MS,
  );

  it("never changes a state in place", () => {
    const { puzzle, actions } = WINS[id](3);
    const state = game.start(puzzle);
    const before = JSON.stringify(state);
    game.apply(state, actions[0]);

    expect(JSON.stringify(state)).toBe(before);
  });

  it.each([null, 1, "x", {}, [], { cells: [], deck: [], order: [], subs: [], heights: [] }])(
    "rejects %j as a puzzle",
    (value) => {
      expect(game.isPuzzle(value)).toBe(false);
    },
  );

  it.each([null, -1, 0.5, "x", { type: "x" }, { cell: -1 }])("rejects %j as an action", (value) => {
    expect(game.isAction(value)).toBe(false);
  });
});
