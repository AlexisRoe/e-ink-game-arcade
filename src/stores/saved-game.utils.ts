import type { GameId } from "@/arcade/catalog.constants";
import type { AnyGame, GameOptions } from "@/arcade/game.types";
import { cleanOptions } from "@/arcade/options.utils";
import { isAnything, isCount, isInt, isObject, isOneOf, isOptions } from "@/storage/guards.utils";
import { readJson } from "@/storage/local-storage.utils";
import { gameStorageKey, STORED_ACTIONS_MAX } from "@/storage/storage.constants";
import { RESULTS, type Result } from "./history.store";

/** A round as it is persisted; the state follows from the puzzle and the actions. */
export interface SavedGame {
  /** Rule settings fixed at the start. */
  options: GameOptions;
  /** The puzzle, in the game's own format. */
  puzzle: unknown;
  /** Everything played so far, in the game's own format. */
  actions: readonly unknown[];
  /** Playing time so far in milliseconds. */
  playedMs: number;
  /** Playing, or over and waiting for the player to close the result. */
  status: "playing" | Result;
  /** Number of the history entry once the game is over and recorded, else null. */
  entry: number | null;
}

/** A round with the state that follows from it. */
export interface Round {
  /** The persisted part. */
  saved: SavedGame;
  /** Current state, in the game's own format. */
  state: unknown;
}

/** Plays `actions` from the start of `puzzle`; null when one of them is illegal. */
export function replay(game: AnyGame, puzzle: unknown, actions: readonly unknown[]): unknown {
  let state: unknown = game.start(puzzle);

  for (const action of actions) {
    state = game.apply(state, action);

    if (state === null) return null;
  }

  return state;
}

/** Rebuilds a stored round. Anything malformed or illegal drops it. */
export function restoreRound(game: AnyGame, value: unknown): Round | null {
  if (
    !isObject(value) ||
    !isOptions(value.options) ||
    !game.isPuzzle(value.puzzle) ||
    !Array.isArray(value.actions) ||
    value.actions.length > STORED_ACTIONS_MAX ||
    !value.actions.every(game.isAction) ||
    !isCount(value.playedMs) ||
    !(value.status === "playing" || isOneOf(value.status, RESULTS)) ||
    !(value.entry === null || isInt(value.entry, 1, Number.MAX_SAFE_INTEGER))
  ) {
    return null;
  }

  const { puzzle, actions, playedMs, status, entry } = value;
  const state = replay(game, puzzle, actions);

  if (state === null) return null;

  const outcome = game.outcome(state);
  const isConsistent =
    outcome === null ? status === "playing" || status === "given-up" : status === outcome;

  if (!isConsistent) return null;

  return {
    saved: { options: cleanOptions(game, value.options), puzzle, actions, playedMs, status, entry },
    state,
  };
}

/** True when a round of game `id` is stored. Its content is only checked when the game is loaded. */
export function hasSavedGame(id: GameId): boolean {
  return isObject(readJson(gameStorageKey(id), isAnything, null));
}
