import type { ComponentType } from "react";
import type { RandomInt } from "@/utils/random.utils";

/** Result of a game that was played to its end. */
export type Outcome = "won" | "lost" | "draw";

/** Chosen value per option field. */
export type GameOptions = Readonly<Record<string, string>>;

/** One rule setting with a few choices. */
export interface OptionField {
  /** Key in {@link GameOptions}. */
  readonly id: string;
  /** Text in front of the choices. */
  readonly legend: string;
  /** The choices in display order. */
  readonly choices: readonly { readonly value: string; readonly label: string }[];
  /** Choice of a new installation. */
  readonly initial: string;
  /** Shows the choices as a dropdown, for more of them than fit as radio buttons. */
  readonly isDropdown?: boolean;
  /** Any other than the initial choice replaces all other fields, e.g. a ready-made scenario. */
  readonly isExclusive?: boolean;
}

/** A labelled value, e.g. "Mines 10". */
export interface Figure {
  /** Name of the value. */
  readonly label: string;
  /** The value. */
  readonly value: string | number;
}

/** Props of a game's board. */
export interface BoardProps<Action, State> {
  /** Position to show. */
  state: State;
  /** Rule settings of this game. */
  options: GameOptions;
  /** The game is finished; nothing can be played any more. */
  over: boolean;
  /** A dialog covers the board: games in which time passes must stand still. */
  isPaused?: boolean;
  /** Plays an action. The function keeps its identity; illegal actions are ignored. */
  onAction: (action: Action) => void;
}

/**
 * Everything the arcade needs to know about a game. A game is its puzzle plus its
 * actions; the state is always replayed. All functions are pure.
 */
export interface GameModule<Puzzle, Action, State> {
  /** Rule settings; they apply to new games. */
  readonly options: readonly OptionField[];
  /** Makes a new puzzle. `stage` is the one the player has reached, from 1 on. */
  readonly create: (options: GameOptions, randomInt: RandomInt, stage: number) => Puzzle;
  /** True for a complete, playable puzzle. Stored data is untrusted. */
  readonly isPuzzle: (value: unknown) => value is Puzzle;
  /** True for a well-formed action; whether it is legal is checked by replaying it. */
  readonly isAction: (value: unknown) => value is Action;
  /** Position before the first action. */
  readonly start: (puzzle: Puzzle) => State;
  /** Position after `action`, or null when it is against the rules. */
  readonly apply: (state: State, action: Action) => State | null;
  /** Result, or null while the game goes on. */
  readonly outcome: (state: State) => Outcome | null;
  /** Moves made by the player. */
  readonly moves: (state: State) => number;
  /** Values shown above the board and in the result. */
  readonly figures: (state: State) => readonly Figure[];
  /** Points of a finished game, more is better. Only for games with points. */
  readonly score?: (state: State) => number;
  /** Answer of the app to the last action, or null when it is the player's turn. */
  readonly respond?: (state: State, randomInt: RandomInt) => Action | null;
  /** True while the last action can be taken back. Games that reveal something have no undo. */
  readonly canUndo?: (state: State) => boolean;
  /** Lets a lost round be tried again: the actions of it that the next try starts with. */
  readonly retryActions?: (actions: readonly Action[], puzzle: Puzzle) => readonly Action[];
  /** False when a lost round cannot be tried again with these options, e.g. an endless one. */
  readonly canRetry?: (options: GameOptions) => boolean;
  /** True for rounds that only end by losing: their points count, but not as a win or a loss. */
  readonly isEndless?: (options: GameOptions) => boolean;
  /** For games with stages: the stage that a won round leads to, or null. */
  readonly nextStage?: (state: State) => number | null;
  /** Heading of the result instead of the usual one. */
  readonly headline?: (state: State) => string | null;
  /** False for games that do not belong in the history, e.g. between two people. */
  readonly isRecorded?: (options: GameOptions) => boolean;
  /** The board with its controls. */
  readonly Board: ComponentType<BoardProps<Action, State>>;
  /** Shows a button next to the menu that opens the rules, for games that need them more often. */
  readonly hasHelp?: boolean;
  /** Explanation of the rules. */
  readonly Rules: ComponentType;
}

/** A game whose own types are hidden from the arcade, which only passes them through. */
export type AnyGame = GameModule<unknown, unknown, unknown>;

/** Checks the types of a game and hides them from the arcade. */
export function defineGame<Puzzle, Action, State>(
  game: GameModule<Puzzle, Action, State>,
): AnyGame {
  return game as unknown as AnyGame;
}
