import { lazy, useCallback, useState } from "react";
import type { DialogState } from "@/features/dialogs/dialog.types";
import { gameScreenOf } from "@/features/game/game-screen.component";
import { LoadBoundary } from "@/features/game/load-boundary.component";
import { StartScreen } from "@/features/start/start-screen.component";
import { usePlayClock } from "@/hooks/play-clock.hook";
import { usePwaAutoUpdate } from "@/hooks/pwa-update.hook";
import { useThemeEffect } from "@/hooks/theme.hook";
import { useGameStore } from "@/stores/game.store";
import { useSettingsStore } from "@/stores/settings.store";
import { AppDialogs } from "./app-dialogs.component";

/** Ideas for further games, loaded when they are opened. */
const IdeasScreen = lazy(() => import("@/features/ideas/ideas-screen.component"));

/** The game on screen, or the arcade when none is, plus dialogs. */
export function App() {
  usePwaAutoUpdate();
  usePlayClock();
  const active = useGameStore((state) => state.active);
  const savedIds = useGameStore((state) => state.savedIds);
  const choose = useGameStore((state) => state.choose);
  const leave = useGameStore((state) => state.leave);
  const theme = useSettingsStore((state) => state.theme);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [isShowingIdeas, setIsShowingIdeas] = useState(false);
  const openMenu = useCallback(() => setDialog({ kind: "menu" }), []);
  const openRules = useCallback(() => active && setDialog({ kind: "rules", id: active }), [active]);
  const GameScreen = active && gameScreenOf(active);

  useThemeEffect(theme);

  return (
    <>
      {GameScreen ? (
        <LoadBoundary key={active} onBack={leave}>
          <GameScreen isPaused={dialog !== null} onHelp={openRules} onMenu={openMenu} />
        </LoadBoundary>
      ) : isShowingIdeas ? (
        <LoadBoundary key="ideas" onBack={() => setIsShowingIdeas(false)}>
          <IdeasScreen onBack={() => setIsShowingIdeas(false)} />
        </LoadBoundary>
      ) : (
        <StartScreen
          savedIds={savedIds}
          onPlay={choose}
          onRules={(id) => setDialog({ kind: "rules", id })}
          onOptions={(id) => setDialog({ kind: "options", id })}
          onIdeas={() => setIsShowingIdeas(true)}
          onSettings={() => setDialog({ kind: "settings" })}
          onHistory={() => setDialog({ kind: "history" })}
        />
      )}
      <AppDialogs dialog={dialog} setDialog={setDialog} />
    </>
  );
}
