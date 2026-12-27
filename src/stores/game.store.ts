import { create } from "zustand";
import { GAME_IDS, type GameId } from "@/arcade/catalog.constants";
import type { AnyGame } from "@/arcade/game.types";
import { cleanOptions, optionsText } from "@/arcade/options.utils";
import { MAX_COUNTED_PAUSE_MS } from "@/config/app.config";
import { isAnything, isGameId } from "@/storage/guards.utils";
import { readJson, removeItem, writeJson } from "@/storage/local-storage.utils";
import { ACTIVE_STORAGE_KEY, gameStorageKey } from "@/storage/storage.constants";
import { cryptoRandomInt } from "@/utils/random.utils";
import { type Result, useHistoryStore } from "./history.store";
import { hasSavedGame, type Round, replay, restoreRound, type SavedGame } from "./saved-game.utils";
import { FIRST_STAGE, useSettingsStore } from "./settings.store";

/** A round whose game code is loaded. */
export interface OpenRound extends Round {
  /** Name of the game. */
  id: GameId;
  /** Its code. */
  game: AnyGame;
}

/** Game flow: state plus actions. */
export interface GameState {
  /** Game on screen, or null for the arcade. Its code may still be loading. */
  active: GameId | null;
  /** The round on screen, once its code is loaded. */
  round: OpenRound | null;
  /** Games with a stored round. */
  savedIds: readonly GameId[];
  /** Reads what is stored, like a start of the app. */
  load: () => void;
  /** Goes to a game. The round appears once the game is loaded and calls `enter`. */
  choose: (id: GameId) => void;
  /** Continues the stored round of a loaded game, or starts a new one. */
  enter: (id: GameId, game: AnyGame) => void;
  /** Goes back to the arcade. The round stays stored unless nothing was played. */
  leave: () => void;
  /** Plays an action; false when it is against the rules. */
  act: (action: unknown) => boolean;
  /** Takes the last action back. */
  undo: () => void;
  /** Ends the round as given up. A round without a move is dropped and not recorded. */
  giveUp: () => void;
  /** Stores the player name of the finished round and closes it. */
  finish: (name: string) => void;
  /** Closes the finished round and starts another one, with the same puzzle if wanted. */
  playAgain: (name: string, samePuzzle: boolean) => void;
  /** Adds the time since the last action and stops the clock until `resumeClock`. */
  pauseClock: () => void;
  /** Starts counting the playing time again. */
  resumeClock: () => void;
}

/** Reads the state at the start of the app. */
function loadState(): Pick<GameState, "active" | "round" | "savedIds"> {
  const active = readJson(ACTIVE_STORAGE_KEY, isAnything, null);

  return {
    active: isGameId(active) ? active : null,
    round: null,
    savedIds: GAME_IDS.filter(hasSavedGame),
  };
}

/** The game on screen, persisted after every change. */
export const useGameStore = create<GameState>()((set, get) => {
  /** Time of the last counted moment, or null while the clock is stopped. */
  let countedUntil: number | null = Date.now();

  /** Persists and shows a changed round. */
  const save = (round: OpenRound) => {
    writeJson(gameStorageKey(round.id), round.saved);
    const { savedIds } = get();
    set({ round, savedIds: savedIds.includes(round.id) ? savedIds : [...savedIds, round.id] });
  };

  /** Removes the stored round of a game. */
  const drop = (id: GameId) => {
    removeItem(gameStorageKey(id));
    set({ round: null, savedIds: get().savedIds.filter((saved) => saved !== id) });
  };

  /** Shows a game, or the arcade. */
  const show = (active: GameId | null) => {
    writeJson(ACTIVE_STORAGE_KEY, active);
    set({ active, round: null });
  };

  /** Playing time including the time since the last action; long pauses are capped. */
  const countTime = (saved: SavedGame): number => {
    const now = Date.now();
    const pause = countedUntil === null ? 0 : now - countedUntil;
    countedUntil = now;

    return saved.playedMs + Math.min(Math.max(0, pause), MAX_COUNTED_PAUSE_MS);
  };

  /** Lets the app answer until it is the player's turn again. */
  const respond = (game: AnyGame, start: unknown, actions: readonly unknown[]) => {
    let state = start;
    const all = [...actions];
    let answer = game.respond?.(state, cryptoRandomInt) ?? null;

    while (answer !== null) {
      const next = game.apply(state, answer);

      if (next === null) break;

      state = next;
      all.push(answer);
      answer = game.respond?.(state, cryptoRandomInt) ?? null;
    }

    return { state, actions: all };
  };

  /** Starts a round with `puzzle`, or with a new one made from the current settings. */
  const start = (id: GameId, game: AnyGame, again: SavedGame | null) => {
    const settings = useSettingsStore.getState();
    const options = again?.options ?? cleanOptions(game, settings.options[id] ?? {});
    const puzzle =
      again?.puzzle ?? game.create(options, cryptoRandomInt, settings.stages[id] ?? FIRST_STAGE);
    const kept = again ? (game.retryActions?.(again.actions, puzzle) ?? []) : [];
    const { state, actions } = respond(game, replay(game, puzzle, kept), kept);
    countedUntil = Date.now();
    save({
      id,
      game,
      state,
      saved: { options, puzzle, actions, playedMs: 0, status: "playing", entry: null },
    });
  };

  /** Records the finished round under the last used name and shows the result. */
  const end = (round: OpenRound, status: Result) => {
    const { id, game, state, saved } = round;
    const isEndless = game.isEndless?.(saved.options) ?? false;
    const isRecorded = game.isRecorded?.(saved.options) ?? true;
    const stage = status === "won" ? (game.nextStage?.(state) ?? null) : null;

    if (stage !== null) useSettingsStore.getState().reachStage(id, stage);

    const entry = isRecorded
      ? useHistoryStore.getState().add({
          name: useSettingsStore.getState().lastName,
          game: id,
          setup: optionsText(game, saved.options),
          result: status,
          score: status === "given-up" ? null : (game.score?.(state) ?? null),
          moves: game.moves(state),
          playedMs: saved.playedMs,
          end: Date.now(),
          ...(isEndless && { isEndless }),
        })
      : null;
    save({ ...round, saved: { ...saved, status, entry } });
  };

  /** Stores the name of the finished round and removes the round. */
  const close = (round: OpenRound, name: string) => {
    if (round.saved.entry !== null) {
      useSettingsStore.getState().save({ lastName: name });
      useHistoryStore.getState().rename(round.saved.entry, name);
    }

    drop(round.id);
  };

  return {
    ...loadState(),
    load: () => set(loadState()),
    choose: show,
    enter: (id, game) => {
      if (get().round?.id === id) return;

      const stored = restoreRound(game, readJson(gameStorageKey(id), isAnything, null));
      countedUntil = Date.now();

      if (stored) set({ round: { id, game, ...stored } });
      else start(id, game, null);
    },
    leave: () => {
      get().pauseClock();
      const { round } = get();

      if (round?.saved.status === "playing" && round.game.moves(round.state) === 0) drop(round.id);

      show(null);
    },
    act: (action) => {
      const { round } = get();

      if (round?.saved.status !== "playing") return false;

      const { game, saved } = round;
      const played = game.apply(round.state, action);

      if (played === null) return false;

      const { state, actions } = respond(game, played, [...saved.actions, action]);
      const next = { ...round, state, saved: { ...saved, actions, playedMs: countTime(saved) } };
      const outcome = game.outcome(state);

      if (outcome) end(next, outcome);
      else save(next);

      return true;
    },
    undo: () => {
      const { round } = get();

      if (round?.saved.status !== "playing" || !useSettingsStore.getState().undo) return;

      const { game, saved } = round;

      if (saved.actions.length === 0 || !game.canUndo?.(round.state)) return;

      const actions = saved.actions.slice(0, -1);
      save({
        ...round,
        state: replay(game, saved.puzzle, actions),
        saved: { ...saved, actions, playedMs: countTime(saved) },
      });
    },
    giveUp: () => {
      const { round } = get();

      if (round?.saved.status !== "playing") return;

      if (round.game.moves(round.state) === 0) {
        drop(round.id);
        show(null);
      } else {
        const saved = { ...round.saved, playedMs: countTime(round.saved) };
        end({ ...round, saved }, "given-up");
      }
    },
    finish: (name) => {
      const { round } = get();

      if (!round || round.saved.status === "playing") return;

      close(round, name);
      show(null);
    },
    playAgain: (name, samePuzzle) => {
      const { round } = get();

      if (!round || round.saved.status === "playing") return;

      const { id, game, saved } = round;
      const isSame = samePuzzle && (game.canRetry?.(saved.options) ?? true);
      close(round, name);
      start(id, game, isSame ? saved : null);
    },
    pauseClock: () => {
      const { round } = get();

      if (round?.saved.status === "playing") {
        save({ ...round, saved: { ...round.saved, playedMs: countTime(round.saved) } });
      }

      countedUntil = null;
    },
    resumeClock: () => {
      countedUntil = Date.now();
    },
  };
});
