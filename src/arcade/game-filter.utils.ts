import { CATALOG, type Category, GAME_IDS, type GameId, type Tag } from "./catalog.constants";

/** Filter value that lets every category or tag through. */
export const ALL = "all";

/** What the choice of games is narrowed down to. */
export interface GameFilter {
  /** Part of the name, as it was typed. */
  readonly search: string;
  /** Only games of this category. */
  readonly category: Category | typeof ALL;
  /** Only games with this tag. */
  readonly tag: Tag | typeof ALL;
  /** Only games marked as favourites. */
  readonly onlyFavourites: boolean;
}

/** The filter that shows every game. */
export const NO_FILTER: GameFilter = {
  search: "",
  category: ALL,
  tag: ALL,
  onlyFavourites: false,
};

/** A name without case, spaces and hyphens, so that "tic tac" finds "Tic-Tac-Toe". */
const plain = (text: string): string => text.toLowerCase().replace(/[\s-]+/g, "");

/** True when the filter can hide a game. */
export const isFiltering = ({ search, category, tag, onlyFavourites }: GameFilter): boolean =>
  plain(search) !== "" || category !== ALL || tag !== ALL || onlyFavourites;

/** Games that meet all conditions, in catalog order. */
export function filterGames(
  { search, category, tag, onlyFavourites }: GameFilter,
  favourites: readonly GameId[],
): GameId[] {
  const wanted = plain(search);

  return GAME_IDS.filter((id) => {
    const game = CATALOG[id];

    return (
      plain(game.name).includes(wanted) &&
      (category === ALL || game.category === category) &&
      (tag === ALL || game.tags.includes(tag)) &&
      (!onlyFavourites || favourites.includes(id))
    );
  });
}
