import { useState } from "react";
import { CATALOG } from "@/arcade/catalog.constants";
import type { GameOptions } from "@/arcade/game.types";
import { type LoadedGameProps, lazyPerGame } from "@/arcade/lazy-game.utils";
import { cleanOptions } from "@/arcade/options.utils";
import { useSettingsStore } from "@/stores/settings.store";
import { RadioGroup } from "./form-fields.component";
import { Modal } from "./modal.component";

/** Props of the dialogs that need the code of a game. */
interface GameDialogProps {
  /** Closes the dialog. */
  onClose: () => void;
}

/** Rules of one game and how to play it in this app. */
function RulesDialog({ id, game, onClose }: GameDialogProps & LoadedGameProps) {
  return (
    <Modal title={`${CATALOG[id].name}: rules`} onClose={onClose} wide list>
      <div className="scroll">
        <game.Rules />
      </div>
      <div className="row">
        <button type="button" className="pri" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/** Props of {@link OptionFields}. */
interface OptionFieldsProps {
  /** Chosen values; missing or unknown ones count as the initial choice. */
  value: GameOptions;
  /** Called with all values after a change. */
  onChange: (value: GameOptions) => void;
}

/** The choices for new games of one game. */
function OptionFields({
  game,
  value,
  onChange,
}: OptionFieldsProps & Pick<LoadedGameProps, "game">) {
  const options = cleanOptions(game, value);

  return game.options.map((field) => (
    <RadioGroup
      key={field.id}
      name={field.id}
      legend={field.legend}
      options={field.choices}
      value={options[field.id] ?? field.initial}
      onChange={(choice) => onChange({ ...options, [field.id]: choice })}
      stacked
    />
  ));
}

/** Rule settings of one game. */
function OptionsDialog({ id, game, onClose }: GameDialogProps & LoadedGameProps) {
  const { options, saveOptions } = useSettingsStore();
  const [form, setForm] = useState(() => cleanOptions(game, options[id] ?? {}));

  return (
    <Modal title={`${CATALOG[id].name}: options`} onClose={onClose}>
      <OptionFields game={game} value={form} onChange={setForm} />
      <p>Applies from the next game.</p>
      <div className="row">
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="pri"
          onClick={() => {
            saveOptions(id, form);
            onClose();
          }}
        >
          Save
        </button>
      </div>
    </Modal>
  );
}

/** Lazy rules dialog of a game. */
export const rulesDialogOf = lazyPerGame<GameDialogProps>(RulesDialog);

/** Lazy options dialog of a game. */
export const optionsDialogOf = lazyPerGame<GameDialogProps>(OptionsDialog);

/** Lazy choices for new games of a game, to be shown in another dialog. */
export const optionFieldsOf = lazyPerGame<OptionFieldsProps>(OptionFields);
