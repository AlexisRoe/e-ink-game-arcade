import type { GameId } from "@/arcade/catalog.constants";
import { filterGames, type GameFilter } from "@/arcade/game-filter.utils";
import { useFilterStore } from "@/stores/filter.store";
import { useSettingsStore } from "@/stores/settings.store";

/** The filtered choice of games and what changes it. */
interface FilteredGames {
  /** Games to show. */
  ids: readonly GameId[];
  /** Games marked with a star. */
  favourites: readonly GameId[];
  /** The current filter. */
  filter: GameFilter;
  /** Changes some conditions of the filter. */
  onChange: (patch: Partial<GameFilter>) => void;
  /** Shows every game again. */
  onReset: () => void;
  /** Marks a game, or takes the mark away. */
  onFavourite: (id: GameId) => void;
}

/** Filters the choice of games. */
export function useFilteredGames(): FilteredGames {
  const filter = useFilterStore((state) => state.filter);
  const onChange = useFilterStore((state) => state.change);
  const onReset = useFilterStore((state) => state.reset);
  const favourites = useSettingsStore((state) => state.favourites);
  const onFavourite = useSettingsStore((state) => state.toggleFavourite);

  return {
    ids: filterGames(filter, favourites),
    favourites,
    filter,
    onChange,
    onReset,
    onFavourite,
  };
}
