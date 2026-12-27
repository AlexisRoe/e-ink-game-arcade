import { type ComponentType, type LazyExoticComponent, lazy } from "react";
import type { GameId } from "./catalog.constants";
import type { AnyGame } from "./game.types";
import { loadGame } from "./game-loader.utils";

/** Props every component made by {@link lazyPerGame} gets from the loader. */
export interface LoadedGameProps {
  /** Name of the game. */
  id: GameId;
  /** Its code. */
  game: AnyGame;
}

/**
 * Returns a function that gives the lazy version of `Component` for a game: it suspends
 * until the game is loaded. After a failed load the next call tries again.
 */
export function lazyPerGame<Props extends object>(
  Component: ComponentType<Props & LoadedGameProps>,
): (id: GameId) => LazyExoticComponent<ComponentType<Props>> {
  const components = new Map<GameId, LazyExoticComponent<ComponentType<Props>>>();

  return (id) => {
    const known = components.get(id);

    if (known) return known;

    const component = lazy(async () => {
      try {
        const game = await loadGame(id);

        return { default: (props: Props) => <Component {...props} id={id} game={game} /> };
      } catch (error) {
        components.delete(id);

        throw error;
      }
    });
    components.set(id, component);

    return component;
  };
}
