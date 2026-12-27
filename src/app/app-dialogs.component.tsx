import type { DialogState } from "@/features/dialogs/dialog.types";
import { optionsDialogOf, rulesDialogOf } from "@/features/dialogs/game-dialogs.component";
import { HistoryDialog } from "@/features/dialogs/history-dialog.component";
import { SettingsDialog } from "@/features/dialogs/settings-dialog.component";
import { ConfirmDialog, MenuDialog } from "@/features/dialogs/simple-dialogs.component";
import { LoadBoundary } from "@/features/game/load-boundary.component";
import { useGameStore } from "@/stores/game.store";
import { useHistoryStore } from "@/stores/history.store";
import { useSettingsStore } from "@/stores/settings.store";

/** Props of {@link AppDialogs}. */
interface AppDialogsProps {
  /** Open dialog, or null. */
  dialog: DialogState | null;
  /** Opens another dialog, or closes it with null. */
  setDialog: (dialog: DialogState | null) => void;
}

/** The open dialog. */
export function AppDialogs({ dialog, setDialog }: AppDialogsProps) {
  const { active, round, giveUp, leave } = useGameStore();
  const settings = useSettingsStore();
  const history = useHistoryStore();
  const close = () => setDialog(null);

  switch (dialog?.kind) {
    case "menu":
      return (
        <MenuDialog
          onRules={() => active && setDialog({ kind: "rules", id: active })}
          onSettings={() => setDialog({ kind: "settings" })}
          onHistory={() => setDialog({ kind: "history" })}
          onGiveUp={() => {
            const isStarted = round !== null && round.game.moves(round.state) > 0;

            if (!isStarted) giveUp();

            setDialog(isStarted ? { kind: "askGiveUp" } : null);
          }}
          onLeave={() => {
            leave();
            close();
          }}
          onClose={close}
        />
      );
    case "askGiveUp":
      return (
        <ConfirmDialog
          title="Give up this game?"
          text="It cannot be continued. To play something else and come back later, choose Other games in the menu."
          confirm="Give up"
          cancel="Keep playing"
          onConfirm={() => {
            giveUp();
            close();
          }}
          onCancel={close}
        />
      );
    case "rules":
    case "options": {
      const GameDialog = (dialog.kind === "rules" ? rulesDialogOf : optionsDialogOf)(dialog.id);

      return (
        <LoadBoundary onBack={close}>
          <GameDialog onClose={close} />
        </LoadBoundary>
      );
    }
    case "settings":
      return (
        <SettingsDialog
          settings={settings}
          onSave={(data) => {
            settings.save(data);
            close();
          }}
          onClose={close}
        />
      );
    case "history":
      return (
        <HistoryDialog
          entries={history.entries}
          onAskClear={() => setDialog({ kind: "askClear" })}
          onClose={close}
        />
      );
    case "askClear":
      return (
        <ConfirmDialog
          title="Clear the history?"
          text="This removes every recorded game and the statistics."
          confirm="Clear"
          cancel="Keep"
          onConfirm={() => {
            history.clear();
            setDialog({ kind: "history" });
          }}
          onCancel={() => setDialog({ kind: "history" })}
        />
      );
    default:
      return null;
  }
}
