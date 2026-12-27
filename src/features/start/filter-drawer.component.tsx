import type { KeyboardEvent, RefObject } from "react";
import { CATEGORIES, type Category, TAGS, type Tag } from "@/arcade/catalog.constants";
import { ALL, type GameFilter, isFiltering } from "@/arcade/game-filter.utils";
import { Dropdown, type DropdownOption } from "@/features/dialogs/dropdown.component";
import { Star } from "./star.component";

/** Choices of the category. */
const CATEGORY_OPTIONS: readonly DropdownOption<Category | typeof ALL>[] = [
  { value: ALL, label: "All" },
  ...(Object.keys(CATEGORIES) as Category[]).map((value) => ({ value, label: CATEGORIES[value] })),
];

/** Choices of the tag. */
const TAG_OPTIONS: readonly DropdownOption<Tag | typeof ALL>[] = [
  { value: ALL, label: "All" },
  ...(Object.keys(TAGS) as Tag[]).map((value) => ({ value, label: TAGS[value] })),
];

/** Props of {@link FilterDrawer}. */
interface FilterDrawerProps {
  /** The current filter. */
  filter: GameFilter;
  /** Changes some conditions. */
  onChange: (patch: Partial<GameFilter>) => void;
  /** Shows every game again. */
  onReset: () => void;
  /** Number of games that are shown. */
  count: number;
  /** Closes the drawer; the filter stays. */
  onClose: () => void;
  /** Key handler of the drawer. */
  onKeyDown: (event: KeyboardEvent) => void;
  /** The drawer itself. */
  drawerRef: RefObject<HTMLElement | null>;
}

/**
 * Search and filters, in a drawer at the top of the screen. It is not modal: the games below follow
 * every change and can be played at once.
 */
export function FilterDrawer({
  filter,
  onChange,
  onReset,
  count,
  onClose,
  onKeyDown,
  drawerRef,
}: FilterDrawerProps) {
  const { search, category, tag, onlyFavourites } = filter;

  return (
    <section
      className="drawer"
      role="dialog"
      aria-label="Find games"
      tabIndex={-1}
      ref={drawerRef}
      onKeyDown={onKeyDown}
    >
      <div className="top">
        <h2>Find games</h2>
        <p aria-live="polite">{count === 1 ? "1 game" : `${count} games`}</p>
        <button type="button" disabled={!isFiltering(filter)} onClick={onReset}>
          Show all
        </button>
        <button type="button" className="pri" onClick={onClose}>
          Done
        </button>
      </div>
      <div className="filters">
        <label className="field">
          <span>Name</span>
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={search}
            onChange={(event) => onChange({ search: event.target.value })}
            // Closes the keyboard of the tablet, which covers the games.
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          />
        </label>
        <div className="field">
          <span aria-hidden="true">Category</span>
          <Dropdown
            label="Category"
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={(value) => onChange({ category: value })}
          />
        </div>
        <div className="field">
          <span aria-hidden="true">Tag</span>
          <Dropdown
            label="Tag"
            options={TAG_OPTIONS}
            value={tag}
            onChange={(value) => onChange({ tag: value })}
          />
        </div>
        <button
          type="button"
          className="marked"
          aria-pressed={onlyFavourites}
          onClick={() => onChange({ onlyFavourites: !onlyFavourites })}
        >
          <Star isFilled={onlyFavourites} />
          Favourites
        </button>
      </div>
    </section>
  );
}
