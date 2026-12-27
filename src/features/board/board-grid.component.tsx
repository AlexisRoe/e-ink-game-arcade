import type { CSSProperties, ReactNode } from "react";

/** Props of {@link BoardGrid}. */
interface BoardGridProps {
  /** Cells per row. */
  cols: number;
  /** Cells per column. */
  rows: number;
  /** Accessible name. */
  label: string;
  /** The cells. */
  children: ReactNode;
  /** Extra class for the look of a game. */
  className?: string;
}

/** Square cells in rows, as large as the free space allows. */
export function BoardGrid({ cols, rows, label, children, className = "" }: BoardGridProps) {
  return (
    <div className="board-area">
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be a grid container everywhere */}
      <div
        className={`grid ${className}`}
        role="group"
        aria-label={label}
        style={{ "--cols": cols, "--rows": rows } as CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}
