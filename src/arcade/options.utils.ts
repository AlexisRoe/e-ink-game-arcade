import type { AnyGame, GameOptions } from "./game.types";

/** Options of a game with every missing or unknown choice replaced by its initial one. */
export function cleanOptions(game: Pick<AnyGame, "options">, stored: GameOptions): GameOptions {
  return Object.fromEntries(
    game.options.map(({ id, choices, initial }) => [
      id,
      choices.some(({ value }) => value === stored[id]) ? (stored[id] as string) : initial,
    ]),
  );
}

/** The options in a few words, e.g. "Medium". */
export function optionsText(game: Pick<AnyGame, "options">, options: GameOptions): string {
  return game.options
    .flatMap(({ id, choices }) => choices.find(({ value }) => value === options[id])?.label ?? [])
    .join(", ");
}
