import { useLayoutEffect, useState } from "react";
import { CATALOG } from "@/arcade/catalog.constants";
import type { Figure } from "@/arcade/game.types";
import { type LoadedGameProps, lazyPerGame } from "@/arcade/lazy-game.utils";
import { isRetryable, optionsText } from "@/arcade/options.utils";
import { GameOverDialog } from "@/features/dialogs/game-over-dialog.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { type OpenRound, useGameStore } from "@/stores/game.store";
import type { Result } from "@/stores/history.store";
import { useSettingsStore } from "@/stores/settings.store";
import { formatDuration } from "@/utils/text.utils";
import { GameBar } from "./game-bar.component";

/** Heading of the result. */
const HEADLINES: Readonly<Record<Result, string>> = {
  won: "You won!",
  lost: "You lost",
  draw: "It is a draw",
  "given-up": "Game given up",
};

/** Heading and values of a finished round. */
function resultOf({ game, saved, state }: OpenRound): { title: string; figures: Figure[] } {
  if (saved.status === "playing") return { title: "", figures: [] };

  const hasScore = game.score !== undefined && saved.status !== "given-up";
  const headline = saved.status === "given-up" ? null : game.headline?.(state);

  return {
    title: headline ?? HEADLINES[saved.status],
    figures: [
      ...(hasScore ? [{ label: "Score", value: game.score?.(state) ?? 0 }] : []),
      ...game.figures(state),
      { label: "Time", value: formatDuration(saved.playedMs) },
    ],
  };
}

/** Props of {@link GameScreen}. */
interface GameScreenProps {
  /** A dialog is open in front of the game. */
  isPaused: boolean;
  /** Opens the rules of the game. */
  onHelp: () => void;
  /** Opens the menu. */
  onMenu: () => void;
}

/** A loaded game: bar, board and, at the end, the result. */
function GameScreen({ id, game, isPaused, onHelp, onMenu }: GameScreenProps & LoadedGameProps) {
  const { round, enter, act, undo, finish, playAgain } = useGameStore();
  const { undo: undoEnabled, lastName } = useSettingsStore();
  const [isLooking, setIsLooking] = useState(false);
  const onAction = useStableCallback((action: unknown) => {
    act(action);
  });
  const onResult = useStableCallback(() => setIsLooking(false));

  useLayoutEffect(() => enter(id, game), [enter, id, game]);

  if (round?.id !== id) return null;

  const { saved, state } = round;
  const over = saved.status !== "playing";
  const { title, figures } = resultOf(round);
  const setup = optionsText(game, saved.options);

  return (
    <main className="app">
      <GameBar
        name={CATALOG[id].name}
        figures={game.figures(state)}
        undoEnabled={undoEnabled && game.canUndo !== undefined}
        canUndo={saved.actions.length > 0 && (game.canUndo?.(state) ?? false)}
        over={over}
        onUndo={undo}
        onHelp={game.hasHelp ? onHelp : null}
        onMenu={onMenu}
        onResult={onResult}
      />
      <div className="play">
        <game.Board
          state={state}
          options={saved.options}
          over={over}
          isPaused={isPaused}
          onAction={onAction}
        />
      </div>
      {over && !isLooking && (
        <GameOverDialog
          title={title}
          subtitle={setup ? `${CATALOG[id].name} (${setup})` : CATALOG[id].name}
          figures={figures}
          lastName={saved.entry === null ? null : lastName}
          canRetry={saved.status === "lost" && isRetryable(game, saved.options)}
          onLook={() => setIsLooking(true)}
          onFinish={finish}
          onAgain={(name, samePuzzle) => {
            setIsLooking(false);
            playAgain(name, samePuzzle);
          }}
        />
      )}
    </main>
  );
}

/** Lazy screen of a game. */
export const gameScreenOf = lazyPerGame<GameScreenProps>(GameScreen);
