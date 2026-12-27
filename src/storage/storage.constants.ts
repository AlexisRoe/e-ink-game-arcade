import type { GameId } from "@/arcade/catalog.constants";

/** localStorage key of the open round of a game (ADR 0004). */
export const gameStorageKey = (id: GameId): string => `arcade_game_${id}_v1`;

/** localStorage key of the game on screen. */
export const ACTIVE_STORAGE_KEY = "arcade_active_v1";

/** localStorage key of the game history. */
export const HISTORY_STORAGE_KEY = "arcade_history_v1";

/** localStorage key of the settings. */
export const SETTINGS_STORAGE_KEY = "arcade_settings_v1";

/** Most actions of one game accepted from storage. */
export const STORED_ACTIONS_MAX = 20000;

/** Longest option value accepted from storage. */
export const STORED_OPTION_MAX = 20;

/** Longest description of the rule settings accepted from storage. */
export const STORED_SETUP_MAX = 80;
