import { memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { INK } from "@/styles/theme.constants";
import { type BridgesState, bridgesPerIsland, isBlocked, SEAS } from "./bridges.utils";

/** Distance of two parallel bridges from the middle, in cells. */
const DOUBLE_OFFSET = 0.09;

/** Props of {@link Island}. */
interface IslandProps {
  /** Index of the island. */
  index: number;
  /** Column, from 0. */
  x: number;
  /** Row, from 0. */
  y: number;
  /** Bridges it needs. */
  need: number;
  /** Bridges it has. */
  has: number;
  /** Frame around it, or null. */
  mark: "selected" | "target" | null;
  /** Selects it or builds a bridge to it. */
  onTap: (index: number) => void;
}

/** One island: outlined while bridges are missing, solid when the number fits. */
const Island = memo(function Island({ index, x, y, need, has, mark, onTap }: IslandProps) {
  const progress = has === need ? "complete" : has > need ? "too-many" : null;

  return (
    <button
      type="button"
      className={[mark, progress].filter(Boolean).join(" ")}
      style={{ gridColumn: x + 1, gridRow: y + 1 }}
      aria-label={`Island in row ${y + 1}, column ${x + 1}: ${has} of ${need} bridges${mark ? `, ${mark}` : ""}`}
      onClick={() => onTap(index)}
    >
      <span>{need}</span>
    </button>
  );
});

/** The sea with its islands and bridges. */
export function BridgesBoard({ state, over, onAction }: BoardProps<number, BridgesState>) {
  const [picked, setPicked] = useState<number | null>(null);
  const { cells, needs, links, counts, sea } = state;
  const { cols, rows } = SEAS[sea];
  const selected = over || picked === null || picked >= cells.length ? null : picked;
  const has = bridgesPerIsland(cells.length, links, counts);
  /** Link per island that can be reached from the selected one. */
  const targets = new Map(
    links.flatMap((link, index) => {
      if (selected === null || (link.a !== selected && link.b !== selected)) return [];

      return counts[index] === 0 && isBlocked(links, counts, link)
        ? []
        : [[link.a === selected ? link.b : link.a, index] as const];
    }),
  );
  const onTap = useStableCallback((island: number) => {
    const link = targets.get(island);

    // The island stays selected, so a second bridge takes one more tap.
    if (link !== undefined) onAction(link);
    else setPicked(island === selected ? null : island);
  });
  const middleOf = (island: number) => {
    const cell = cells[island] ?? 0;

    return { x: (cell % cols) + 0.5, y: Math.floor(cell / cols) + 0.5 };
  };

  return (
    <BoardGrid cols={cols} rows={rows} label="Sea" className="bridges">
      <svg viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true" stroke={INK} strokeWidth="0.07">
        {links.flatMap(({ a, b }, index) => {
          const from = middleOf(a);
          const to = middleOf(b);
          const count = counts[index] ?? 0;
          const offsets = count === 0 ? [] : count === 1 ? [0] : [-DOUBLE_OFFSET, DOUBLE_OFFSET];

          return offsets.map((offset) => {
            const dx = from.x === to.x ? offset : 0;
            const dy = from.x === to.x ? 0 : offset;

            return (
              <line
                key={`${a}-${b}-${offset}`}
                x1={from.x + dx}
                y1={from.y + dy}
                x2={to.x + dx}
                y2={to.y + dy}
              />
            );
          });
        })}
      </svg>
      {cells.map((cell, index) => (
        <Island
          key={cell}
          index={index}
          x={cell % cols}
          y={Math.floor(cell / cols)}
          need={needs[index] ?? 0}
          has={has[index] ?? 0}
          mark={index === selected ? "selected" : targets.has(index) ? "target" : null}
          onTap={onTap}
        />
      ))}
    </BoardGrid>
  );
}
