import type { GameId } from "@/arcade/catalog.constants";
import { isFiltering } from "@/arcade/game-filter.utils";
import { useDrawer } from "./drawer.hook";
import { useEndlessRow } from "./endless-row.hook";
import { FilterDrawer } from "./filter-drawer.component";
import { GameCard } from "./game-card.component";
import { useFilteredGames } from "./game-filter.hook";

/** Props of {@link StartScreen}. */
interface StartScreenProps {
  /** Games with an open round. */
  savedIds: readonly GameId[];
  /** Goes to a game. */
  onPlay: (id: GameId) => void;
  /** Opens the rules of a game. */
  onRules: (id: GameId) => void;
  /** Opens the rule settings of a game. */
  onOptions: (id: GameId) => void;
  /** Opens the ideas for further games. */
  onIdeas: () => void;
  /** Opens the settings of the arcade. */
  onSettings: () => void;
  /** Opens the history. */
  onHistory: () => void;
}

/** Choice of a game. No code of any game is loaded here (ADR 0002). */
export function StartScreen({
  savedIds,
  onPlay,
  onRules,
  onOptions,
  onIdeas,
  onSettings,
  onHistory,
}: StartScreenProps) {
  const { ids, favourites, filter, onChange, onReset, onFavourite } = useFilteredGames();
  const { isEndless, rowRef, onScroll } = useEndlessRow(ids.length, filter);
  const { isOpen, open, close, onKeyDown, buttonRef, drawerRef } = useDrawer();
  const isFiltered = isFiltering(filter);
  const renderCards = (set: string, isCopy = false) =>
    ids.map((id) => (
      <GameCard
        key={`${set}-${id}`}
        id={id}
        isSaved={savedIds.includes(id)}
        isFavourite={favourites.includes(id)}
        isCopy={isCopy}
        onPlay={onPlay}
        onRules={onRules}
        onOptions={onOptions}
        onFavourite={onFavourite}
      />
    ));

  return (
    <main className="start">
      {/* The open drawer covers the header. */}
      <header inert={isOpen}>
        <h1>Game Arcade</h1>
        <button
          type="button"
          ref={buttonRef}
          className={isFiltered ? "pri" : undefined}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={open}
        >
          {isFiltered ? `Search (${ids.length})` : "Search"}
        </button>
        <button type="button" onClick={onIdeas}>
          Ideas
        </button>
        <button type="button" onClick={onHistory}>
          History
        </button>
        <button type="button" onClick={onSettings}>
          Settings
        </button>
      </header>
      {isOpen && (
        <FilterDrawer
          filter={filter}
          onChange={onChange}
          onReset={onReset}
          count={ids.length}
          onClose={close}
          onKeyDown={onKeyDown}
          drawerRef={drawerRef}
        />
      )}
      {ids.length > 0 ? (
        <div className="modes" ref={rowRef} onScroll={onScroll}>
          {[
            ...(isEndless ? renderCards("before", true) : []),
            ...renderCards("games"),
            ...(isEndless ? renderCards("after", true) : []),
          ]}
        </div>
      ) : (
        <div className="empty" role="status">
          <b>No games found</b>
          <p>
            {filter.onlyFavourites && favourites.length === 0
              ? "Tap the star of a game to make it a favourite."
              : "No game matches the search and all filters."}
          </p>
          <button type="button" className="pri" onClick={onReset}>
            Show all games
          </button>
        </div>
      )}
    </main>
  );
}
