import { useState } from "react";
import { CATALOG } from "@/arcade/catalog.constants";
import type { GameOptions } from "@/arcade/game.types";
import { type LoadedGameProps, lazyPerGame } from "@/arcade/lazy-game.utils";
import { cleanOptions, exclusiveField } from "@/arcade/options.utils";
import { useSettingsStore } from "@/stores/settings.store";
import { Dropdown } from "./dropdown.component";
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

/** The choices for new games of one game. An exclusive choice disables all other fields. */
export function OptionFields({
  game,
  value,
  onChange,
}: OptionFieldsProps & Pick<LoadedGameProps, "game">) {
  const options = cleanOptions(game, value);
  const only = exclusiveField(game, options);

  return (
    <>
      {game.options.map(({ id, legend, choices, initial, isDropdown }) => {
        const shared = {
          value: options[id] ?? initial,
          onChange: (choice: string) => onChange({ ...options, [id]: choice }),
          disabled: only !== null && only.id !== id,
        };

        return isDropdown ? (
          <div key={id} className="option">
            <span aria-hidden="true">{legend}</span>
            <Dropdown label={legend} options={choices} {...shared} />
          </div>
        ) : (
          <RadioGroup key={id} name={id} legend={legend} options={choices} {...shared} stacked />
        );
      })}
      {only && <p role="status">{only.legend} sets everything else.</p>}
    </>
  );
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
