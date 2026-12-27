import { useState } from "react";
import type { Figure } from "@/arcade/game.types";
import { NAME_MAX_LENGTH } from "@/config/app.config";
import { Modal } from "./modal.component";

/** Props of {@link GameOverDialog}. */
interface GameOverDialogProps {
  /** Result in a few words. */
  title: string;
  /** Game and rule settings. */
  subtitle: string;
  /** Values of the finished round. */
  figures: readonly Figure[];
  /** Name entered after the last game, or null when the round is not recorded. */
  lastName: string | null;
  /** The same puzzle can be tried again, starting with the plan made so far. */
  canRetry: boolean;
  /** Hides the dialog to look at the board. */
  onLook: () => void;
  /** Saves the name and goes to the arcade. */
  onFinish: (name: string) => void;
  /** Saves the name and starts again. */
  onAgain: (name: string, samePuzzle: boolean) => void;
}

/** Result of a finished round with the player's name to enter. */
export function GameOverDialog({
  title,
  subtitle,
  figures,
  lastName,
  canRetry,
  onLook,
  onFinish,
  onAgain,
}: GameOverDialogProps) {
  const [name, setName] = useState(lastName ?? "");
  // Stays on after leaving the field, so the buttons do not move away under a tap.
  const [typing, setTyping] = useState(false);
  const trimmed = name.trim();

  return (
    <Modal title={title} onClose={onLook} centered typing={typing}>
      <p>{subtitle}</p>
      <dl className="result spread">
        {figures.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {lastName !== null && (
        <label className="name-field">
          Your name
          <input
            type="text"
            className="name"
            maxLength={NAME_MAX_LENGTH}
            size={NAME_MAX_LENGTH}
            autoComplete="off"
            value={name}
            onFocus={() => setTyping(true)}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onFinish(trimmed);
            }}
          />
          <small>up to {NAME_MAX_LENGTH} characters</small>
        </label>
      )}
      <div className="row">
        <button type="button" onClick={onLook}>
          Look at the board
        </button>
        <button type="button" onClick={() => onFinish(trimmed)}>
          Other games
        </button>
        <button
          type="button"
          className={canRetry ? undefined : "pri"}
          onClick={() => onAgain(trimmed, false)}
        >
          {canRetry ? "New puzzle" : "Play again"}
        </button>
        {canRetry && (
          <button type="button" className="pri" onClick={() => onAgain(trimmed, true)}>
            Change the plan
          </button>
        )}
      </div>
    </Modal>
  );
}
