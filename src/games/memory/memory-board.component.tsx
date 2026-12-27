import { memo } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { LAYOUTS, type MemoryState } from "./memory.utils";
import { PICTURES } from "./pictures.component";

/** Props of {@link Card}. */
interface CardProps {
  /** Position on the table. */
  card: number;
  /** Picture to show, or null for a card that is face down. */
  picture: number | null;
  /** The pair is found. */
  isFound: boolean;
  /** Turns the card up. */
  onTap: (card: number) => void;
}

/** One card; it is only drawn again when it is turned. */
const Card = memo(function Card({ card, picture, isFound, onTap }: CardProps) {
  const shown = picture === null ? null : PICTURES[picture];

  return (
    <button
      type="button"
      className={isFound ? "found" : shown ? "up" : "down"}
      aria-label={`Card ${card + 1}: ${shown?.name ?? "face down"}${isFound ? ", found" : ""}`}
      onClick={() => onTap(card)}
    >
      {shown && (
        <svg
          viewBox="0 0 40 40"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        >
          {shown.art}
        </svg>
      )}
    </button>
  );
});

/** The cards on the table. */
export function MemoryBoard({ state, onAction }: BoardProps<number, MemoryState>) {
  const { cols, rows } = LAYOUTS[String(state.deck.length)] ?? { cols: 1, rows: 1 };

  return (
    <BoardGrid cols={cols} rows={rows} label="Cards" className="memory">
      {state.deck.map((picture, card) => {
        const isFound = state.found.includes(card);

        return (
          <Card
            // biome-ignore lint/suspicious/noArrayIndexKey: a card is its position
            key={card}
            card={card}
            picture={isFound || state.open.includes(card) ? picture : null}
            isFound={isFound}
            onTap={onAction}
          />
        );
      })}
    </BoardGrid>
  );
}
