import { memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { range } from "@/utils/grid.utils";
import {
  GUESS_COUNT,
  letterMarks,
  type Mark,
  rate,
  refusal,
  type SecretWordState,
  WORD_LENGTH,
} from "./secret-word.utils";

/** Rows of the letter keys. */
const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"] as const;

/** Hints in words. */
const MARK_NAMES: Readonly<Record<Mark, string>> = {
  exact: "right place",
  present: "in the word, but elsewhere",
  absent: "not in the word",
};

/** Accessible name of a letter with its hint. */
const nameOf = (letter: string, mark: Mark | undefined): string =>
  mark ? `${letter.toUpperCase()}: ${MARK_NAMES[mark]}` : letter.toUpperCase();

/** Props of {@link Cell}. */
interface CellProps {
  /** Its letter, or "" while it is empty. */
  letter: string;
  /** Hint, once the word was guessed. */
  mark: Mark | undefined;
}

/** One letter of a guess; it is only drawn again when it changes. */
const Cell = memo(function Cell({ letter, mark }: CellProps) {
  return (
    <span className={mark} role="img" aria-label={letter ? nameOf(letter, mark) : "empty"}>
      <span>{letter}</span>
    </span>
  );
});

/** Props of {@link Key}. */
interface KeyProps {
  /** Its letter. */
  letter: string;
  /** Best hint so far. */
  mark: Mark | undefined;
  /** Types the letter. */
  onTap: (letter: string) => void;
}

/** One letter key; it is only drawn again when its hint changes. */
const Key = memo(function Key({ letter, mark, onTap }: KeyProps) {
  return (
    <button
      type="button"
      className={mark}
      aria-label={nameOf(letter, mark)}
      onClick={() => onTap(letter)}
    >
      <span>{letter}</span>
    </button>
  );
});

/** The guesses and the keys of one round. */
function Desk({ state, over, onAction }: BoardProps<string, SecretWordState>) {
  const { word, guesses } = state;
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const keys = letterMarks(state);

  const change = (text: string) => {
    setDraft(text);
    setProblem(null);
  };
  const onTap = useStableCallback((letter: string) => {
    if (!over && draft.length < WORD_LENGTH) change(draft + letter);
  });
  const guess = () => {
    const reason = refusal(state, draft);

    if (reason) {
      setProblem(reason);

      return;
    }

    onAction(draft);
    change("");
  };

  return (
    <div className="board-area">
      {/* biome-ignore lint/a11y/useSemanticElements: the parts have names of their own */}
      <div className="secret-word" role="group" aria-label="Word board">
        <div className="words">
          {range(GUESS_COUNT).map((row) => {
            const guessed = guesses[row];
            const text = guessed ?? (row === guesses.length && !over ? draft : "");
            const marks = guessed ? rate(word, guessed) : [];

            return (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be a grid container everywhere
              <div key={row} role="group" aria-label={`Guess ${row + 1}`}>
                {range(WORD_LENGTH).map((place) => (
                  <Cell key={place} letter={text[place] ?? ""} mark={marks[place]} />
                ))}
              </div>
            );
          })}
        </div>
        <div className="desk">
          <p role="status">
            {over ? (
              <>
                The word was <b>{word.toUpperCase()}</b>.
              </>
            ) : (
              (problem ?? "Find the word with five letters.")
            )}
          </p>
          {KEY_ROWS.map((row) => (
            <div key={row} className="keys">
              {[...row].map((letter) => (
                <Key key={letter} letter={letter} mark={keys.get(letter)} onTap={onTap} />
              ))}
            </div>
          ))}
          <div className="row">
            <button
              type="button"
              disabled={over || draft === ""}
              onClick={() => change(draft.slice(0, -1))}
            >
              Delete
            </button>
            <button
              type="button"
              className="pri"
              disabled={over || draft.length < WORD_LENGTH}
              onClick={guess}
            >
              Guess
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Board of Secret Word. A new word starts with an empty row, whatever was typed before. */
export function SecretWordBoard(props: BoardProps<string, SecretWordState>) {
  return <Desk key={props.state.word} {...props} />;
}
