import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CATALOG, GAME_IDS, type GameId } from "@/arcade/catalog.constants";
import * as loader from "@/arcade/game-loader.utils";
import { PACES } from "@/games/defender/defender.constants";
import type { DungeonState } from "@/games/dungeon-master/dungeon.types";
import { STEP_INTERVAL_MS } from "@/games/dungeon-master/dungeon-board.component";
import { FLOW_INTERVAL_MS } from "@/games/watershed/watershed-board.component";
import { useGameStore } from "@/stores/game.store";
import { useHistoryStore } from "@/stores/history.store";
import { useSettingsStore } from "@/stores/settings.store";
import { almostWon, openSaved } from "@/test/games.utils";
import { App } from "./app.component";

const click = (name: string | RegExp, scope = screen as Pick<typeof screen, "getByRole">) =>
  userEvent.click(scope.getByRole("button", { name }));
const tile = (id: GameId) => within(screen.getByRole("region", { name: CATALOG[id].name }));
/** Waits until the lazy game is on screen. */
const board = async (id: GameId) => {
  await screen.findByRole("heading", { name: CATALOG[id].name, level: 1 });

  return screen.getByRole("group", { name: /board|field|cards|sea|lights|land|dungeon/i });
};
const round = () => useGameStore.getState().round;

describe("arcade", () => {
  it.each(GAME_IDS)("opens %s, explains it and returns", async (id) => {
    render(<App />);
    await click("Play", tile(id));
    expect(await board(id)).toBeVisible();
    await click("Menu");
    await click("Rules");
    expect(
      await screen.findByRole("dialog", { name: `${CATALOG[id].name}: rules` }),
    ).toHaveTextContent("Goal:");
    await userEvent.keyboard("{Escape}");
    await click("Menu");
    await click("Other games");
    expect(screen.getByRole("heading", { name: "Game Arcade" })).toBeVisible();
  });

  it("loads no game before one is opened", () => {
    const load = vi.spyOn(loader, "loadGame");
    render(<App />);
    expect(load).not.toHaveBeenCalled();
    load.mockRestore();
  });

  it("offers to continue and opens where the player left", async () => {
    const { saved } = almostWon("bridges");
    openSaved("bridges", saved);
    const { unmount } = render(<App />);
    await board("bridges");
    expect(round()?.saved.actions).toEqual(saved.actions);
    await click("Menu");
    await click("Other games");
    expect(tile("bridges").getByRole("button", { name: "Continue" })).toBeVisible();
    expect(tile("sonar").getByRole("button", { name: "Play" })).toBeVisible();
    unmount();
  });

  it("applies the options of a game", async () => {
    render(<App />);
    await click("Options", tile("memory"));
    await userEvent.click(await screen.findByRole("radio", { name: "12 cards" }));
    await click("Save");
    await click("Play", tile("memory"));
    expect(within(await board("memory")).getAllByRole("button")).toHaveLength(12);
  });

  it("shows a way out when a game cannot be loaded, and can try again", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi.spyOn(loader, "loadGame").mockRejectedValue(new Error("offline"));
    // The options dialog of this game was not loaded by another test.
    render(<App />);
    await click("Options", tile("turncoat"));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    load.mockRestore();
    await click("Back");
    await click("Options", tile("turncoat"));
    expect(await screen.findByRole("dialog", { name: "Turncoat: options" })).toBeVisible();
    log.mockRestore();
  });

  it("switches the theme", async () => {
    render(<App />);
    await click("Settings");
    await userEvent.click(screen.getByRole("radio", { name: "Dark" }));
    await click("Save");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("finding games", () => {
  const games = () =>
    screen.queryAllByRole("region").map((game) => game.getAttribute("aria-label"));
  const pick = async (list: string, option: string) => {
    await userEvent.click(screen.getByRole("combobox", { name: list }));
    await userEvent.click(screen.getByRole("option", { name: option }));
  };

  it("marks favourites and shows only them", async () => {
    render(<App />);
    await click("Search");
    await click("Favourites");
    expect(screen.getByRole("status")).toHaveTextContent("Tap the star");
    await click("Show all games");
    await click("Favourite", tile("mill"));
    expect(tile("mill").getByRole("button", { name: "Favourite" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await click("Favourites");
    expect(games()).toEqual(["Mill"]);
    await click("Favourite", tile("mill"));
    expect(games()).toEqual([]);
  });

  it("combines the filters, and keeps them while a game is played", async () => {
    render(<App />);
    await click("Search");
    expect(screen.getByRole("button", { name: "Show all" })).toBeDisabled();
    await pick("Category", "Classics");
    await pick("Tag", "Deduction");
    expect(games()).toEqual(["Sonar", "Minesweeper"]);
    await click("Play", tile("sonar"));
    await board("sonar");
    await click("Menu");
    await click("Other games");
    expect(games()).toEqual(["Sonar", "Minesweeper"]);
    expect(screen.queryByRole("dialog")).toBeNull();
    await click("Search (2)");
    await click("Show all");
    expect(games()).toHaveLength(GAME_IDS.length);
  });

  it("searches by name", async () => {
    render(<App />);
    expect(screen.queryByRole("textbox")).toBeNull();
    await click("Search");
    expect(screen.getByRole("dialog", { name: "Find games" })).toHaveFocus();
    const search = screen.getByRole("textbox", { name: "Name" });
    await userEvent.type(search, "tic tac{Enter}");
    expect(games()).toEqual(["Tic-Tac-Toe"]);
    expect(search).not.toHaveFocus();
    await userEvent.type(search, "x");
    expect(screen.getByRole("status")).toHaveTextContent("No games found");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Search (0)" })).toHaveFocus();
    await click("Search (0)");
    await click("Done");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("playing", () => {
  it("gives up after asking and lists the round in the history", async () => {
    render(<App />);
    await click("Play", tile("sonar"));
    await click("Row 1, column 1: unknown", within(await board("sonar")));
    await click("Menu");
    await click("Give up");
    await click("Give up");
    expect(screen.getByRole("dialog", { name: "Game given up" })).toBeVisible();
    await userEvent.type(screen.getByRole("textbox"), "MIA{Enter}");

    await click("History");
    expect(screen.getByRole("cell", { name: "MIA" })).toBeVisible();
    await userEvent.click(screen.getByRole("combobox", { name: "Show" }));
    await userEvent.click(screen.getByRole("option", { name: "Memory" }));
    expect(screen.getByText("No games of Memory yet")).toBeVisible();
    await click("Clear history");
    await click("Clear");
    expect(useHistoryStore.getState().entries).toEqual([]);
  });

  it("hides the result to look at the board, and starts again", async () => {
    const { saved, last } = almostWon("blackout");
    openSaved("blackout", saved);
    render(<App />);
    await board("blackout");
    act(() => {
      useGameStore.getState().act(last);
    });
    expect(screen.getByRole("dialog", { name: "You won!" })).toBeVisible();
    await click("Look at the board");
    expect(screen.queryByRole("dialog")).toBeNull();
    await click("Result");
    await click("Play again");
    expect(round()?.saved).toMatchObject({ status: "playing", actions: [] });
  });

  it("captures in Turncoat with two taps, and undoes", async () => {
    const cells = new Array(25).fill(null);
    cells[0] = "rook";
    cells[4] = "knight";
    cells[24] = "pawn";
    openSaved("turncoat", { ...almostWon("turncoat").saved, puzzle: { cells }, actions: [] });
    render(<App />);
    const grid = within(await board("turncoat"));
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    await click("Row 1, column 1: rook", grid);
    await click("Row 1, column 5: knight, target", grid);
    expect(grid.getByRole("button", { name: "Row 1, column 5: knight" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("No capture is left");
    await click("Undo");
    expect(grid.getByRole("button", { name: "Row 1, column 1: rook" })).toBeVisible();
  });

  it("builds bridges with two taps", async () => {
    openSaved("bridges", { ...almostWon("bridges").saved, actions: [] });
    const { container } = render(<App />);
    await board("bridges");
    const [island] = container.querySelectorAll<HTMLElement>(".bridges button");
    fireEvent.click(island as HTMLElement);
    const [target] = container.querySelectorAll<HTMLElement>(".bridges .target");
    fireEvent.click(target as HTMLElement);
    fireEvent.click(target as HTMLElement);
    expect(container.querySelectorAll(".bridges line")).toHaveLength(2);
  });

  it("flags and digs in Minesweeper", async () => {
    render(<App />);
    await click("Play", tile("minesweeper"));
    const field = within(await board("minesweeper"));
    await click("Flag");
    await click("Row 1, column 1: closed", field);
    expect(screen.getByTestId("Mines left")).toHaveTextContent("9");
    await click("Dig");
    await click("Row 5, column 5: closed", field);
    expect(field.getByRole("button", { name: "Row 5, column 5: 0 mines around" })).toBeVisible();
  });

  it("lets the water run by itself, one step at a time", async () => {
    openSaved("watershed", { ...almostWon("watershed").saved, actions: [] });
    render(<App />);
    await board("watershed");
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: "Let it rain" }));
    const wet = () => screen.getAllByRole("button", { name: /, wet$/ }).length;
    expect(wet()).toBe(1);
    act(() => vi.advanceTimersByTime(FLOW_INTERVAL_MS));
    expect(round()?.saved.actions).toHaveLength(2);
    for (let i = 0; i < 80; i++) act(() => vi.advanceTimersByTime(FLOW_INTERVAL_MS));
    expect(round()?.saved.status).toBe("lost");
    expect(screen.getByRole("button", { name: "Change the plan" })).toBeVisible();
    vi.useRealTimers();
  });

  it("flies in Defender: time starts with the first command and stops with the menu", async () => {
    render(<App />);
    await click("Play", tile("defender"));
    await board("defender");
    vi.useFakeTimers();
    const steps = () => round()?.saved.actions;
    const pass = () => act(() => vi.advanceTimersByTime(PACES.slow));
    pass();
    expect(steps()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Faster" }));
    pass();
    expect(steps()).toEqual(["faster", "wait"]);
    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: " ", repeat: true });
    expect(steps()).toEqual(["faster", "wait", "fire"]);
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    pass();
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(steps()).toHaveLength(3);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    pass();
    expect(steps()).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Smart bomb, 3 left" }));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    pass();
    expect(steps()).toHaveLength(4);
    vi.useRealTimers();
  });

  it("lets time stand still in Defender when it is played in turns", async () => {
    useSettingsStore.getState().save({ options: { defender: { pace: "turns" } } });
    render(<App />);
    await click("Play", tile("defender"));
    await board("defender");
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: "Wait" }));
    act(() => vi.advanceTimersByTime(PACES.slow * 3));
    expect(round()?.saved.actions).toEqual(["wait"]);
    vi.useRealTimers();
  });

  it("digs, builds and defends in Dungeon Master", async () => {
    openSaved("dungeon-master", { ...almostWon("dungeon-master").saved, actions: [] });
    render(<App />);
    const dungeon = within(await board("dungeon-master"));
    const state = () => round()?.state as DungeonState;
    const works = () => round()?.saved.actions.length;
    const [first] = dungeon.getAllByRole("button", { name: /: floor, on the way/ });

    fireEvent.click(first as HTMLElement);
    expect(screen.getByRole("status")).toHaveTextContent("must keep a way");
    expect(works()).toBe(0);
    expect(dungeon.queryAllByRole("button", { name: /affected/ })).toHaveLength(0);

    await click(/^Goblin/);
    fireEvent.click(first as HTMLElement);
    expect(first).toHaveAccessibleName(/Goblin, level 1, health 17/);
    fireEvent.click(first as HTMLElement);
    expect(dungeon.getAllByRole("button", { name: /affected/ }).length).toBeGreaterThan(0);
    await click(/^Improve/);
    expect(first).toHaveAccessibleName(/Goblin, level 2/);
    await click(/^Remove/);
    await click(/^Gold chest/);
    fireEvent.click(first as HTMLElement);
    expect(first).toHaveAccessibleName(/Gold chest, level 1, health 30/);
    await click("Undo");
    await click("Undo");
    expect(first).toHaveAccessibleName(/Goblin, level 2/);

    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: "Open gate" }));
    act(() => vi.advanceTimersByTime(STEP_INTERVAL_MS));
    expect(state().heroes).toHaveLength(1);
    // During a wave a building shows its effect too; only a tap on heroes is a strike.
    fireEvent.click(first as HTMLElement);
    expect(dungeon.getAllByRole("button", { name: /affected/ }).length).toBeGreaterThan(0);
    expect(state().bolts).toBe(2);
    fireEvent.click(dungeon.getByRole("button", { name: /Warrior/ }));
    expect(state().bolts).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Skip wave" }));
    expect(state().beaten).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Close gate" }));
    const { clock } = state();
    act(() => vi.advanceTimersByTime(STEP_INTERVAL_MS * 3));
    expect(state().clock).toBe(clock);
    vi.useRealTimers();
  });

  it("explains Dungeon Master in pictures, while the raid waits", async () => {
    render(<App />);
    await click("Play", tile("dungeon-master"));
    await board("dungeon-master");
    await click("Open gate");
    await click("Help");
    const help = await screen.findByRole("dialog", { name: "Dungeon Master: rules" });
    expect(within(help).getAllByRole("img")).toHaveLength(6);
    vi.useFakeTimers();
    act(() => vi.advanceTimersByTime(STEP_INTERVAL_MS * 2));
    expect(round()?.saved.actions).toHaveLength(1);
    fireEvent.click(within(help).getByRole("button", { name: "Close" }));
    act(() => vi.advanceTimersByTime(STEP_INTERVAL_MS));
    expect(round()?.saved.actions).toHaveLength(2);
    vi.useRealTimers();
  });

  it("only touches the cells that change", async () => {
    useSettingsStore.getState().save({ options: { sonar: { marks: "off" } } });
    render(<App />);
    await click("Play", tile("sonar"));
    const sea = await board("sonar");
    const observer = new MutationObserver(() => {});
    observer.observe(sea, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    const [first] = within(sea).getAllByRole("button");
    fireEvent.click(first as HTMLElement);
    const changed = new Set(
      observer.takeRecords().map(({ target }) => (target as HTMLElement).closest("button")),
    );
    expect([...changed]).toEqual([first]);
  });
});
