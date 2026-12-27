import { memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import {
  calculate,
  OPERATORS,
  type Operator,
  refusal,
  type TargetAction,
  type TargetState,
} from "./target.utils";

/** Operators in words. */
const OPERATOR_NAMES: Readonly<Record<Operator, string>> = {
  "+": "plus",
  "−": "minus",
  "×": "times",
  "÷": "divided by",
};

/** Props of {@link Tile}. */
interface TileProps {
  /** Place in the list of tiles. */
  place: number;
  /** Its number, or null when it is used up. */
  value: number | null;
  /** It is the first number of the calculation. */
  isChosen: boolean;
  /** Taps it. */
  onTap: (place: number) => void;
}

/** One number tile; it is only drawn again when it changes. */
const Tile = memo(function Tile({ place, value, isChosen, onTap }: TileProps) {
  return (
    <button
      type="button"
      className={value === null ? "used" : undefined}
      disabled={value === null}
      aria-pressed={isChosen}
      aria-label={value === null ? "used" : String(value)}
      onClick={() => onTap(place)}
    >
      {value}
    </button>
  );
});

/** What to tap next. */
function nextTap(first: number | null | undefined, operator: Operator | null): string {
  if (first === null || first === undefined) return "Tap a number.";

  return operator ? `${first} ${operator} … tap the second number.` : `${first} … tap an operator.`;
}

/** The target, its tiles and the operators; beside them the calculations and help. */
export function TargetBoard({ state, over, onAction }: BoardProps<TargetAction, TargetState>) {
  const { tasks, reached, tiles, log, before, hint, mustUseAll } = state;
  const [chosen, setChosen] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const first = chosen === null ? null : (tiles[chosen] ?? null);
  const target = (tasks[reached] ?? tasks.at(-1))?.target;

  const choose = (place: number | null) => {
    setChosen(place);
    setOperator(null);
    setProblem(null);
  };
  const onTap = useStableCallback((place: number) => {
    const second = tiles[place];

    if (over || second === null || second === undefined) return;

    if (first === null || chosen === null || operator === null || place === chosen) {
      choose(place === chosen ? null : place);

      return;
    }

    const result = calculate(first, operator, second);

    if (result === null) {
      setProblem(refusal(first, operator, second));

      return;
    }

    onAction({ type: "combine", a: chosen, operator, b: place });
    // Most of the time the result is needed next, unless a new target has begun.
    const isNewTarget = result === target && (!mustUseAll || log.length === tiles.length - 2);
    choose(isNewTarget ? null : place);
  });

  return (
    <>
      <div className="board-area">
        {/* biome-ignore lint/a11y/useSemanticElements: the parts have names of their own */}
        <div className="sums" role="group" aria-label="Number board">
          <p className="goal">
            Make <b>{target}</b>
          </p>
          <div className="tiles">
            {tiles.map((value, place) => (
              <Tile
                // biome-ignore lint/suspicious/noArrayIndexKey: a tile is its place
                key={place}
                place={place}
                value={value}
                isChosen={place === chosen && value !== null}
                onTap={onTap}
              />
            ))}
          </div>
          <div className="operators">
            {OPERATORS.map((one) => (
              <button
                key={one}
                type="button"
                aria-label={OPERATOR_NAMES[one]}
                aria-pressed={one === operator}
                disabled={first === null || over}
                onClick={() => {
                  setOperator(one);
                  setProblem(null);
                }}
              >
                {one}
              </button>
            ))}
          </div>
          <p className="next" role="status">
            {over ? "All targets reached." : (problem ?? nextTap(first, operator))}
          </p>
        </div>
      </div>
      <aside className="side">
        <p>
          {mustUseAll
            ? "Use every number exactly once."
            : "Use each number once at most. Some may be left over."}
        </p>
        {before !== null && log.length === 0 && (
          <p>
            <b>Reached!</b>
            <br />
            {before}
          </p>
        )}
        {log.length > 0 && (
          <ol className="log">
            {log.map((line, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: lines are only added at the end
              <li key={index}>{line}</li>
            ))}
          </ol>
        )}
        {hint && (
          <p>
            <b>Hint:</b> {hint}
          </p>
        )}
        {!over && (
          <>
            <button
              type="button"
              disabled={hint !== null}
              onClick={() => onAction({ type: "hint" })}
            >
              Hint
              <small>−10 points</small>
            </button>
            <button
              type="button"
              disabled={log.length === 0}
              onClick={() => {
                choose(null);
                onAction({ type: "reset" });
              }}
            >
              Put tiles back
            </button>
          </>
        )}
      </aside>
    </>
  );
}
