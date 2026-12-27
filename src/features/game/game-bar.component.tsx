import { memo } from "react";
import type { Figure } from "@/arcade/game.types";

/** Props of {@link GameBar}. */
interface GameBarProps {
  /** Name of the game. */
  name: string;
  /** Values next to the name. */
  figures: readonly Figure[];
  /** Show the undo button. */
  undoEnabled: boolean;
  /** There is a move to take back. */
  canUndo: boolean;
  /** The round is finished: the menu makes way for its result. */
  over: boolean;
  /** Takes the last move back. */
  onUndo: () => void;
  /** Opens the rules, or null to leave them to the menu. */
  onHelp: (() => void) | null;
  /** Opens the menu. */
  onMenu: () => void;
  /** Shows the result again. */
  onResult: () => void;
}

/** Bar above the board. It shows no running clock, which would refresh the e-ink screen all the time. */
export const GameBar = memo(function GameBar({
  name,
  figures,
  undoEnabled,
  canUndo,
  over,
  onUndo,
  onHelp,
  onMenu,
  onResult,
}: GameBarProps) {
  return (
    <header className="bar">
      <h1>{name}</h1>
      {figures.map(({ label, value }) => (
        <span key={label} data-testid={label}>
          {label} <b>{value}</b>
        </span>
      ))}
      <div className="btns">
        {undoEnabled && !over && (
          <button type="button" disabled={!canUndo} onClick={onUndo}>
            Undo
          </button>
        )}
        {onHelp && (
          <button type="button" onClick={onHelp}>
            Help
          </button>
        )}
        <button type="button" onClick={over ? onResult : onMenu}>
          {over ? "Result" : "Menu"}
        </button>
      </div>
    </header>
  );
});
