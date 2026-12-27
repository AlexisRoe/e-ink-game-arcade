import { create } from "zustand";
import { GAME_IDS, type GameId } from "@/arcade/catalog.constants";
import type { GameOptions } from "@/arcade/game.types";
import { NAME_MAX_LENGTH } from "@/config/app.config";
import { isAnything, isInt, isObject, isOptions, isStr } from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { SETTINGS_STORAGE_KEY } from "@/storage/storage.constants";

/** Stage of a game that was not won yet. */
export const FIRST_STAGE = 1;

/** Colour theme of the app. */
export type Theme = "light" | "dark";

/** Rule settings per game; games without an entry use their initial choices. */
export type OptionsByGame = Readonly<Partial<Record<GameId, GameOptions>>>;

/** Reached stage per game; a game without an entry is at its first one. */
export type StageByGame = Readonly<Partial<Record<GameId, number>>>;

/** User preferences. */
export interface SettingsData {
  /** Rule settings per game; they apply to new games. */
  options: OptionsByGame;
  /** Allow taking moves back. */
  undo: boolean;
  /** Colour theme; light by default. */
  theme: Theme;
  /** Name entered after the last game. */
  lastName: string;
  /** Games marked with a star, in catalog order. */
  favourites: readonly GameId[];
  /** Reached stages of games that have them. */
  stages: StageByGame;
}

/** Default settings for a new installation. */
export const DEFAULT_SETTINGS: Readonly<SettingsData> = {
  options: {},
  undo: true,
  theme: "light",
  lastName: "",
  favourites: [],
  stages: {},
};

/** Keeps the well-formed options of known games. Their choices are checked by the game itself. */
function sanitizeOptions(value: unknown): OptionsByGame {
  if (!isObject(value)) return {};

  return Object.fromEntries(
    GAME_IDS.flatMap((id) => (isOptions(value[id]) ? [[id, value[id]]] : [])),
  );
}

/** Keeps the possible stages of known games. */
function sanitizeStages(value: unknown): StageByGame {
  if (!isObject(value)) return {};

  return Object.fromEntries(
    GAME_IDS.flatMap((id) =>
      isInt(value[id], FIRST_STAGE, Number.MAX_SAFE_INTEGER) ? [[id, value[id]]] : [],
    ),
  );
}

/** Keeps known games, each once and in catalog order. */
function sanitizeFavourites(value: unknown): readonly GameId[] {
  return Array.isArray(value) ? GAME_IDS.filter((id) => value.includes(id)) : [];
}

/**
 * Validates stored settings field by field; missing or invalid fields fall back
 * to their defaults so a new field never resets the others.
 */
export function sanitizeSettings(value: unknown): SettingsData {
  const stored = isObject(value) ? value : {};

  return {
    options: sanitizeOptions(stored.options),
    undo: typeof stored.undo === "boolean" ? stored.undo : DEFAULT_SETTINGS.undo,
    theme: stored.theme === "dark" ? "dark" : "light",
    lastName: isStr(stored.lastName, NAME_MAX_LENGTH) ? stored.lastName : "",
    favourites: sanitizeFavourites(stored.favourites),
    stages: sanitizeStages(stored.stages),
  };
}

/** Settings plus their actions. */
export interface SettingsState extends SettingsData {
  /** Changes some settings and persists all of them. */
  save: (patch: Partial<SettingsData>) => void;
  /** Changes the rule settings of one game. */
  saveOptions: (id: GameId, options: GameOptions) => void;
  /** Notes a reached stage of a game; a lower one than before changes nothing. */
  reachStage: (id: GameId, stage: number) => void;
  /** Marks a game as a favourite, or takes the mark away. */
  toggleFavourite: (id: GameId) => void;
}

/** Loads the settings from localStorage. */
export function loadSettings(): SettingsData {
  return sanitizeSettings(readJson(SETTINGS_STORAGE_KEY, isAnything, null));
}

/** User settings, persisted locally. */
export const useSettingsStore = create<SettingsState>()((set, get) => ({
  ...loadSettings(),
  save: (patch) => {
    const clean = sanitizeSettings({ ...get(), ...patch });
    writeJson(SETTINGS_STORAGE_KEY, clean);
    set(clean);
  },
  saveOptions: (id, options) => get().save({ options: { ...get().options, [id]: options } }),
  reachStage: (id, stage) => {
    const { stages, save } = get();

    if (stage > (stages[id] ?? FIRST_STAGE)) save({ stages: { ...stages, [id]: stage } });
  },
  toggleFavourite: (id) => {
    const { favourites, save } = get();

    save({
      favourites: favourites.includes(id)
        ? favourites.filter((other) => other !== id)
        : [...favourites, id],
    });
  },
}));
