import { type CSSProperties, memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { ToolSwitch } from "@/features/board/tool-switch.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import {
  BLOCKS,
  type Block,
  type Note,
  shownNote,
  type WhodunitAction,
  type WhodunitState,
} from "./whodunit.utils";
import { clueText, headingsOf, namesOf, truthText, VICTIM } from "./whodunit-names.utils";

/** Columns that the names in front of a row take. */
const NAME_COLS = 2;

/** Note after a tap. */
const nextNote = (note: Note): Note => (note === null ? "no" : note === "no" ? "yes" : null);

/** Notes in words. */
const NOTE_NAMES = { no: "no", yes: "yes", implied: "no, because another box is yes" } as const;

/** Place in the grid; both start at 1. */
const at = (row: number, col: number): CSSProperties => ({ gridRow: row, gridColumn: col });

/** Props of {@link Box}. */
interface BoxProps {
  /** Part of the notes. */
  block: Block;
  /** Row in this part. */
  row: number;
  /** Column in this part. */
  col: number;
  /** Boxes per row of a part. */
  size: number;
  /** Both names. */
  name: string;
  /** What the player wrote. */
  note: Note;
  /** What it shows. */
  shown: Note | "implied";
  /** Writes a note. */
  onNote: (block: Block, row: number, col: number, note: Note) => void;
}

/** One box of the notes; it is only drawn again when it changes. */
const Box = memo(function Box({ block, row, col, size, name, note, shown, onNote }: BoxProps) {
  const top = block === "weapon-room" ? size : 0;
  const left = block === "suspect-weapon" ? size : 0;
  const edges = [row === 0 && "first-row", col === 0 && "first-col"];
  const ends = [row === size - 1 && "last-row", col === size - 1 && "last-col"];

  return (
    <button
      type="button"
      className={[shown, ...edges, ...ends].filter(Boolean).join(" ")}
      style={at(top + row + 2, left + col + NAME_COLS + 1)}
      aria-label={`${name}: ${shown ? NOTE_NAMES[shown] : "open"}`}
      onClick={() => onNote(block, row, col, nextNote(note))}
    >
      {shown && (
        <svg viewBox="0 0 40 40" aria-hidden="true" stroke="currentColor" fill="none">
          {shown === "no" && <path d="M12,12L28,28M28,12L12,28" strokeWidth="4" />}
          {shown === "yes" && <path d="M10,21l7,8l14,-18" strokeWidth="5" />}
          {shown === "implied" && <circle cx="20" cy="20" r="2.5" fill="currentColor" />}
        </svg>
      )}
    </button>
  );
});

/** Props of the parts beside the notes. */
interface PanelProps {
  /** Position to show. */
  state: WhodunitState;
  /** Plays an action. */
  onAction: (action: WhodunitAction) => void;
  /** Switches between the clues and the accusation. */
  onSwitch: () => void;
}

/** The case and its clues; a tap strikes a clue out. */
function Clues({ state, over, onAction, onSwitch }: PanelProps & { over: boolean }) {
  return (
    <aside className="side case">
      <p>
        <b>
          {VICTIM} was found dead in the {namesOf(state).rooms[state.scene]}.
        </b>{" "}
        Who was there, and with which weapon?
      </p>
      <ol>
        {state.clues.map((clue, index) => {
          const text = clueText(state, clue);

          return (
            <li key={text}>
              <button
                type="button"
                aria-pressed={state.struck.includes(index)}
                onClick={() => onAction({ type: "strike", clue: index })}
              >
                {text}
              </button>
            </li>
          );
        })}
      </ol>
      {over ? (
        <p role="status">
          <b>{truthText(state)}.</b>
        </p>
      ) : (
        <button type="button" className="accuse" onClick={onSwitch}>
          Accuse…
        </button>
      )}
    </aside>
  );
}

/** Choice of the culprit and the weapon. */
function Accusation({ state, onAction, onSwitch }: PanelProps) {
  const [suspect, setSuspect] = useState("");
  const [weapon, setWeapon] = useState("");
  const { suspects, weapons } = namesOf(state);
  const toolsOf = (names: string[]) =>
    names.map((label, index) => ({ value: String(index), label }));

  return (
    <aside className="side case">
      <p>
        <b>Who did it, and with what?</b> You have only one try.
      </p>
      <div className="choices">
        <ToolSwitch
          label="Culprit"
          tools={toolsOf(suspects)}
          value={suspect}
          onChange={setSuspect}
        />
        <ToolSwitch label="Weapon" tools={toolsOf(weapons)} value={weapon} onChange={setWeapon} />
      </div>
      <div className="choices">
        <button type="button" onClick={onSwitch}>
          Back to the clues
        </button>
        <button
          type="button"
          className="pri"
          disabled={suspect === "" || weapon === ""}
          onClick={() => {
            onAction({ type: "accuse", suspect: Number(suspect), weapon: Number(weapon) });
            onSwitch();
          }}
        >
          Accuse
        </button>
      </div>
    </aside>
  );
}

/** The notes and, beside them, the clues or the accusation. */
export function WhodunitBoard({
  state,
  over,
  onAction,
}: BoardProps<WhodunitAction, WhodunitState>) {
  const [isAccusing, setIsAccusing] = useState(false);
  const size = state.suspects.length;
  const { suspects, weapons, rooms } = namesOf(state);
  const onNote = useStableCallback((block: Block, row: number, col: number, note: Note) =>
    onAction({ type: "note", block, row, col, note }),
  );
  const onSwitch = () => setIsAccusing(!isAccusing);

  return (
    <>
      <BoardGrid
        cols={2 * size + NAME_COLS}
        rows={2 * size + 1}
        label="Note board"
        className="whodunit"
      >
        {[...rooms, ...weapons].map((name, index) => (
          <span key={name} className="col-name" style={at(1, index + NAME_COLS + 1)}>
            {name}
          </span>
        ))}
        {[...suspects, ...weapons].map((name, index) => (
          <span
            key={name}
            className="row-name"
            style={{ gridRow: index + 2, gridColumn: `1 / span ${NAME_COLS}` }}
          >
            {name}
          </span>
        ))}
        {BLOCKS.map((block) => {
          const { rows, cols } = headingsOf(state, block);
          const notes = state.notes[block];

          return rows.map((rowName, row) =>
            cols.map((colName, col) => (
              <Box
                key={`${rowName}, ${colName}`}
                block={block}
                row={row}
                col={col}
                size={size}
                name={`${rowName}, ${colName}`}
                note={notes[row * size + col] ?? null}
                shown={shownNote(notes, size, row, col)}
                onNote={onNote}
              />
            )),
          );
        })}
      </BoardGrid>
      {isAccusing && !over ? (
        <Accusation state={state} onAction={onAction} onSwitch={onSwitch} />
      ) : (
        <Clues state={state} over={over} onAction={onAction} onSwitch={onSwitch} />
      )}
    </>
  );
}
