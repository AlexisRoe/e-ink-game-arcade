import { create } from "zustand";
import { type GameFilter, NO_FILTER } from "@/arcade/game-filter.utils";

/** Filter of the choice of games plus its actions. */
interface FilterState {
  /** The current filter. */
  filter: GameFilter;
  /** Changes some of its conditions. */
  change: (patch: Partial<GameFilter>) => void;
  /** Shows every game again. */
  reset: () => void;
}

/** Filter of the choice of games. Not persisted: a new start shows every game (ADR 0008). */
export const useFilterStore = create<FilterState>()((set, get) => ({
  filter: NO_FILTER,
  change: (patch) => set({ filter: { ...get().filter, ...patch } }),
  reset: () => set({ filter: NO_FILTER }),
}));
