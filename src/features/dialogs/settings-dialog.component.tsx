import { useState } from "react";
import { CATALOG } from "@/arcade/catalog.constants";
import { BUILD_INFO, type BuildInfo } from "@/config/build-info.config";
import { LoadBoundary } from "@/features/game/load-boundary.component";
import type { SettingsData, Theme } from "@/stores/settings.store";
import { AboutInfo } from "./about-info.component";
import { Checkbox, RadioGroup, type RadioOption } from "./form-fields.component";
import { optionFieldsOf } from "./game-dialogs.component";
import { Modal } from "./modal.component";
import { Tabs } from "./tabs.component";

/** The game with a tab of its own. */
const TAB_GAME = "tally";

/** Theme choices. */
const THEME_OPTIONS: readonly RadioOption<Theme>[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Props of {@link SettingsDialog}. */
interface SettingsDialogProps {
  /** Current settings, the starting values of the form. */
  settings: SettingsData;
  /** Saves the edited settings. */
  onSave: (data: Partial<SettingsData>) => void;
  /** Closes without saving. */
  onClose: () => void;
  /** Build shown on the About tab (injectable for tests). */
  buildInfo?: BuildInfo;
}

/** Settings of the arcade itself; the rule settings of a game are in its own dialog. */
export function SettingsDialog({
  settings,
  onSave,
  onClose,
  buildInfo = BUILD_INFO,
}: SettingsDialogProps) {
  const TabGameFields = optionFieldsOf(TAB_GAME);
  const [undo, setUndo] = useState(settings.undo);
  const [theme, setTheme] = useState(settings.theme);
  const [gameOptions, setGameOptions] = useState(settings.options[TAB_GAME]);

  const save = () =>
    onSave({
      undo,
      theme,
      options: gameOptions ? { ...settings.options, [TAB_GAME]: gameOptions } : settings.options,
    });

  return (
    <Modal title="Settings" onClose={onClose} wide list>
      <Tabs
        label="Settings groups"
        tabs={[
          {
            id: "general",
            title: "General",
            content: (
              <>
                <RadioGroup
                  name="theme"
                  legend="Theme"
                  options={THEME_OPTIONS}
                  value={theme}
                  onChange={setTheme}
                />
                <Checkbox label="Allow undo" checked={undo} onChange={setUndo} />
                <p>
                  Games that reveal something, such as Minesweeper, never have undo. The rules of
                  each game are set with its Options button in the arcade.
                </p>
              </>
            ),
          },
          {
            id: TAB_GAME,
            title: CATALOG[TAB_GAME].name,
            content: (
              <LoadBoundary onBack={onClose}>
                <TabGameFields value={gameOptions ?? {}} onChange={setGameOptions} />
                <p>Every new game starts with this level. An open game keeps its own.</p>
              </LoadBoundary>
            ),
          },
          { id: "about", title: "About", content: <AboutInfo info={buildInfo} /> },
        ]}
      />
      <div className="row">
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="pri" onClick={save}>
          Save
        </button>
      </div>
    </Modal>
  );
}
