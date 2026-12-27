import type { AnyGame, GameOptions, OptionField } from "./game.types";

/** Options of a game with every missing or unknown choice replaced by its initial one. */
export function cleanOptions(game: Pick<AnyGame, "options">, stored: GameOptions): GameOptions {
  return Object.fromEntries(
    game.options.map(({ id, choices, initial }) => [
      id,
      choices.some(({ value }) => value === stored[id]) ? (stored[id] as string) : initial,
    ]),
  );
}

/** The field whose choice replaces all other ones now, or null when every field counts. */
export function exclusiveField(
  game: Pick<AnyGame, "options">,
  options: GameOptions,
): OptionField | null {
  return (
    game.options.find(
      ({ id, initial, isExclusive }) => isExclusive && (options[id] ?? initial) !== initial,
    ) ?? null
  );
}

/** True when a lost round with these options can be tried again. */
export const isRetryable = (
  game: Pick<AnyGame, "retryActions" | "canRetry">,
  options: GameOptions,
): boolean => game.retryActions !== undefined && (game.canRetry?.(options) ?? true);

/** The options that count, in a few words, e.g. "Medium". */
export function optionsText(game: Pick<AnyGame, "options">, options: GameOptions): string {
  const only = exclusiveField(game, options);
  const fields = only ? [only] : game.options.filter(({ isExclusive }) => !isExclusive);

  return fields
    .flatMap(({ id, choices }) => choices.find(({ value }) => value === options[id])?.label ?? [])
    .join(", ");
}
