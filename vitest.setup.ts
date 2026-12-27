import "@testing-library/jest-dom/vitest";
import { NO_FILTER } from "./src/arcade/game-filter.utils";
import { useFilterStore } from "./src/stores/filter.store";
import { useGameStore } from "./src/stores/game.store";
import { useHistoryStore } from "./src/stores/history.store";
import { DEFAULT_SETTINGS, useSettingsStore } from "./src/stores/settings.store";

// Every test starts with empty storage, default settings, no filter, no history and no open game.
beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState({ ...DEFAULT_SETTINGS });
  useFilterStore.setState({ filter: NO_FILTER });
  useHistoryStore.setState({ entries: [] });
  useGameStore.getState().load();
  document.documentElement.removeAttribute("data-theme");
});
