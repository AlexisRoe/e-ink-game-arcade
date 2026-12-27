import { CATALOG, CATEGORIES, GAME_IDS, TAGS } from "./catalog.constants";
import { filterGames, type GameFilter, isFiltering, NO_FILTER } from "./game-filter.utils";

const found = (change: Partial<GameFilter>, favourites: Parameters<typeof filterGames>[1] = []) =>
  filterGames({ ...NO_FILTER, ...change }, favourites);

describe("the filter of games", () => {
  it("shows every game without a condition", () => {
    expect(found({})).toEqual(GAME_IDS);
    expect(isFiltering(NO_FILTER)).toBe(false);
    expect(isFiltering({ ...NO_FILTER, search: "  " })).toBe(false);
    expect(isFiltering({ ...NO_FILTER, tag: "quick" })).toBe(true);
  });

  it.each(["tic tac", "TIC-TAC", " tictac "])("finds Tic-Tac-Toe with %j", (search) => {
    expect(found({ search })).toEqual(["tic-tac-toe"]);
  });

  it("searches names only", () => {
    expect(found({ search: "er" })).toContain("dungeon-master");
    expect(found({ search: "village" })).toEqual([]);
  });

  it("narrows down by category, tag and favourites, and by all together", () => {
    expect(found({ category: "board" })).toEqual(["reversi", "mill", "tic-tac-toe"]);
    expect(found({ tag: "defence" })).toEqual(["defender", "dungeon-master", "siege"]);
    expect(found({ onlyFavourites: true })).toEqual([]);
    expect(found({ onlyFavourites: true }, ["mill", "sonar"])).toEqual(["sonar", "mill"]);
    expect(
      found({ category: "board", tag: "quick", onlyFavourites: true, search: "t" }, [
        "mill",
        "tic-tac-toe",
      ]),
    ).toEqual(["tic-tac-toe"]);
  });

  it("has a game for every category and tag, and a tag for every game", () => {
    for (const category of Object.keys(CATEGORIES) as (keyof typeof CATEGORIES)[])
      expect(found({ category })).not.toEqual([]);

    for (const tag of Object.keys(TAGS) as (keyof typeof TAGS)[])
      expect(found({ tag })).not.toEqual([]);

    for (const id of GAME_IDS) expect(CATALOG[id].tags).not.toEqual([]);
  });
});
