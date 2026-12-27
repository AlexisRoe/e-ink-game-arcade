import { GAME_IDS } from "@/arcade/catalog.constants";
import { MAX_COUNTED_PAUSE_MS } from "@/config/app.config";
import { almostWon, GAMES, openSaved } from "@/test/games.utils";
import { useGameStore } from "./game.store";
import { type HistoryEntry, loadHistory, sanitizeHistory, useHistoryStore } from "./history.store";
import { historyStats } from "./history-stats.utils";
import { restoreRound } from "./saved-game.utils";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  sanitizeSettings,
  useSettingsStore,
} from "./settings.store";

const store = () => useGameStore.getState();
const history = () => useHistoryStore.getState().entries;
const enter = (id: (typeof GAME_IDS)[number]) => {
  store().choose(id);
  store().enter(id, GAMES[id]);
};

describe("game store", () => {
  it.each(GAME_IDS)("starts %s and restores it after a restart", (id) => {
    enter(id);
    const saved = store().round?.saved;
    store().load();

    expect(store()).toMatchObject({ active: id, round: null });
    expect(store().savedIds).toEqual([id]);
    store().enter(id, GAMES[id]);
    expect(store().round?.saved).toEqual(saved);
  });

  it.each(GAME_IDS)("records the win of %s once, right away", (id) => {
    const { saved, last } = almostWon(id);
    useSettingsStore.getState().save({ lastName: "ALEX" });
    openSaved(id, saved);
    store().enter(id, GAMES[id]);
    expect(store().round?.saved.actions).toHaveLength(saved.actions.length);

    expect(store().act(last)).toBe(true);
    expect(store().round?.saved).toMatchObject({ status: "won", entry: 1 });
    expect(history()).toMatchObject([{ n: 1, result: "won", name: "ALEX", game: id }]);

    // The result is still there after a restart, and nothing more can be played.
    store().load();
    store().enter(id, GAMES[id]);
    expect(store().round?.saved.status).toBe("won");
    expect(store().act(last)).toBe(false);

    store().finish("MIA");
    expect(store()).toMatchObject({ active: null, round: null, savedIds: [] });
    expect(loadHistory()).toMatchObject([{ name: "MIA" }]);
    expect(loadSettings().lastName).toBe("MIA");
  });

  it("reaches the next stage with a win, never a lower one, and starts there", () => {
    const { saved, last } = almostWon("beamline", 2);
    openSaved("beamline", saved);
    store().enter("beamline", GAMES.beamline);
    store().act(last);
    expect(loadSettings().stages).toEqual({ beamline: 4 });

    store().playAgain("ALEX", false);
    expect(store().round?.saved.puzzle).toMatchObject({ mode: "journey", stage: 4 });

    store().act({ type: "solve" });
    expect(store().round?.saved.status).toBe("lost");
    useSettingsStore.getState().reachStage("beamline", 2);
    expect(loadSettings().stages).toEqual({ beamline: 4 });
    expect(sanitizeSettings({ stages: { beamline: 0, chess: 3, sonar: "x" } }).stages).toEqual({});
  });

  it("keeps several games open at once", () => {
    enter("sonar");
    store().act(3);
    store().leave();
    enter("turncoat");
    openSaved("bridges", almostWon("bridges").saved);
    store().enter("bridges", GAMES.bridges);
    store().leave();

    expect(store().savedIds).toEqual(expect.arrayContaining(["sonar", "bridges"]));
    enter("sonar");
    expect(store().round?.saved.actions).toEqual([3]);
  });

  it("drops an untouched round when it is left or given up", () => {
    enter("memory");
    store().leave();
    expect(store().savedIds).toEqual([]);

    enter("memory");
    store().giveUp();
    expect(store()).toMatchObject({ active: null, savedIds: [] });
    expect(history()).toEqual([]);
  });

  it("records a given up round", () => {
    enter("sonar");
    store().act(0);
    store().giveUp();

    expect(store().round?.saved.status).toBe("given-up");
    expect(history()).toMatchObject([{ result: "given-up", score: null, moves: 1 }]);
  });

  it("undoes only where the game and the settings allow it", () => {
    const { saved, last } = almostWon("blackout");
    openSaved("blackout", saved);
    store().enter("blackout", GAMES.blackout);
    const { actions } = saved;
    useSettingsStore.getState().save({ undo: false });
    store().undo();
    expect(store().round?.saved.actions).toHaveLength(actions.length);

    useSettingsStore.getState().save({ undo: true });
    store().undo();
    expect(store().round?.saved.actions).toEqual(actions.slice(0, -1));
    expect(store().act(actions.at(-1))).toBe(true);
    expect(store().act(last)).toBe(true);

    enter("sonar");
    store().act(1);
    store().undo();
    expect(store().round?.saved.actions).toEqual([1]);
  });

  it("starts again with a new or the same puzzle", () => {
    enter("watershed");
    const puzzle = store().round?.saved.puzzle;
    const stone = [0, 1, 2, 3, 4, 5, 6, 7]
      .flatMap((cell) => [
        { type: "dig", cell },
        { type: "raise", cell },
      ])
      .find((action) => store().act(action));
    store().act({ type: "rain" });

    while (store().act({ type: "flow" }));

    expect(store().round?.saved.status).toBe("lost");
    store().playAgain("A", true);
    expect(store().round?.saved).toMatchObject({
      puzzle,
      actions: [stone],
      status: "playing",
    });
  });

  it("records endless rounds as such, and never tries them again", () => {
    const { saved } = almostWon("watershed");
    const endless = { ...GAMES.watershed, isEndless: () => true, canRetry: () => false };
    openSaved("watershed", saved);
    store().enter("watershed", endless);
    store().giveUp();
    expect(history()).toMatchObject([{ isEndless: true }]);

    store().playAgain("A", true);
    expect(store().round?.saved.puzzle).not.toEqual(saved.puzzle);
    expect(store().round?.saved.actions).toEqual([]);
  });

  it("lets the tablet answer, and does not record games between two people", () => {
    openSaved("tic-tac-toe", {
      ...almostWon("tic-tac-toe").saved,
      actions: [],
    });
    store().enter("tic-tac-toe", GAMES["tic-tac-toe"]);
    store().act(4);
    expect(store().round?.saved.actions).toHaveLength(2);

    openSaved("tic-tac-toe", {
      ...almostWon("tic-tac-toe").saved,
      puzzle: { level: "friend", first: "X" },
      options: { level: "friend" },
    });
    store().enter("tic-tac-toe", GAMES["tic-tac-toe"]);
    store().act(2);
    expect(store().round?.saved).toMatchObject({ status: "won", entry: null });
    expect(history()).toEqual([]);
  });

  it("counts playing time without pauses in the background and caps idle time", () => {
    vi.useFakeTimers();
    enter("sonar");
    vi.advanceTimersByTime(10_000);
    store().pauseClock();
    vi.advanceTimersByTime(500_000);
    store().resumeClock();
    vi.advanceTimersByTime(5_000);
    store().act(0);
    expect(store().round?.saved.playedMs).toBe(15_000);

    vi.advanceTimersByTime(MAX_COUNTED_PAUSE_MS * 10);
    store().act(1);
    expect(store().round?.saved.playedMs).toBe(15_000 + MAX_COUNTED_PAUSE_MS);
    vi.useRealTimers();
  });
});

describe("stored rounds", () => {
  const { saved } = almostWon("turncoat");

  it("are restored when valid", () => {
    expect(restoreRound(GAMES.turncoat, saved)?.saved).toEqual(saved);
  });

  it.each([
    ["nothing", null],
    ["a wrong puzzle", { ...saved, puzzle: { cells: ["dragon"] } }],
    ["a malformed action", { ...saved, actions: [{ from: "__proto__", to: 1 }] }],
    ["an illegal action", { ...saved, actions: [{ from: 0, to: 0 }] }],
    ["a claimed win", { ...saved, status: "won", entry: 1 }],
    ["an unknown status", { ...saved, status: "cheated" }],
    ["a negative time", { ...saved, playedMs: -1 }],
    ["wrong options", { ...saved, options: { pieces: 7 } }],
  ])("are dropped with %s", (_, value) => {
    expect(restoreRound(GAMES.turncoat, value)).toBeNull();
  });

  it("start anew after broken JSON, without touching other games", () => {
    localStorage.setItem("arcade_game_sonar_v1", "{oops");
    openSaved("turncoat", saved);
    expect(store().savedIds).toEqual(["turncoat"]);
    store().enter("sonar", GAMES.sonar);
    expect(store().round?.saved.actions).toEqual([]);
  });

  it("ignore an unknown game on screen", () => {
    localStorage.setItem("arcade_active_v1", '"poker"');
    store().load();
    expect(store().active).toBeNull();
  });
});

describe("settings", () => {
  it("keeps valid fields and replaces invalid ones", () => {
    expect(
      sanitizeSettings({
        options: { sonar: { marks: "off" }, memory: { cards: 20 }, poker: {} },
        undo: "no",
        theme: "pink",
        lastName: "TOOLONG",
        favourites: ["sonar", "poker", "mill", "sonar", 3],
      }),
    ).toEqual({
      ...DEFAULT_SETTINGS,
      options: { sonar: { marks: "off" } },
      favourites: ["sonar", "mill"],
    });
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("remembers favourites after a restart", () => {
    const { toggleFavourite } = useSettingsStore.getState();
    toggleFavourite("mill");
    toggleFavourite("sonar");
    toggleFavourite("mill");

    expect(loadSettings().favourites).toEqual(["sonar"]);
  });
});

describe("history", () => {
  const entry = (result: HistoryEntry["result"], playedMs = 1, moves = 1, score = 1) =>
    ({
      n: 1,
      name: "A",
      game: "sonar",
      setup: "",
      result,
      score,
      moves,
      playedMs,
      end: 1,
    }) satisfies HistoryEntry;

  it("computes statistics from won games only; a draw keeps the streak", () => {
    const entries = [
      entry("won", 90, 50, 300),
      entry("draw"),
      entry("won", 60, 80, 500),
      entry("lost", 5, 2, 900),
      entry("won", 70, 60, 10),
    ];

    expect(historyStats(entries)).toEqual({
      played: 5,
      winnable: 5,
      won: 3,
      winRate: 60,
      bestScore: 500,
      bestTime: 60,
      fewestMoves: 50,
      currentStreak: 1,
      longestStreak: 2,
    });
    expect(historyStats([])).toMatchObject({ winRate: 0, bestTime: null });
  });

  it("counts the points of endless rounds, but not as wins or losses", () => {
    const endless = { ...entry("lost", 9, 9, 700), isEndless: true };
    const entries = [entry("won", 60, 80, 500), endless, { ...endless, score: null }, entry("won")];

    expect(historyStats(entries)).toMatchObject({
      played: 4,
      winnable: 2,
      winRate: 100,
      bestScore: 700,
      bestTime: 1,
      longestStreak: 2,
    });
    expect(sanitizeHistory([endless, { ...endless, isEndless: "yes" }])).toEqual([endless]);
  });

  it("drops invalid entries", () => {
    const valid = entry("won");

    expect(
      sanitizeHistory([valid, { ...valid, game: "poker" }, { ...valid, name: "TOOLONG" }, null]),
    ).toEqual([valid]);
    expect(sanitizeHistory("x")).toEqual([]);
  });
});
