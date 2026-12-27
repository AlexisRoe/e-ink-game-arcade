import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import type { GameFilter } from "@/arcade/game-filter.utils";
import { GAMES_IN_VIEW, wrapOffset } from "./endless-row.utils";

/** Time without a scroll event after which the row stands still. */
const SETTLE_MS = 120;

/** What the row of games needs to have no end. */
interface EndlessRow {
  /** The games are repeated before and after the row. */
  isEndless: boolean;
  /** The row of games. */
  rowRef: RefObject<HTMLDivElement | null>;
  /** Scroll handler of the row. */
  onScroll: () => void;
}

/** Width of one set of games; 0 while the copies are not shown. */
function measurePeriod(row: HTMLElement, count: number): number {
  const first = row.children[0];
  const last = row.children[2 * count];

  if (!first || !last) return 0;

  return (last.getBoundingClientRect().left - first.getBoundingClientRect().left) / 2;
}

/** Moves the row to the same games in the middle set. */
function wrapRow(row: HTMLElement | null, count: number): void {
  if (!row) return;

  const period = measurePeriod(row, count);

  if (period <= 0) return;

  const offset = wrapOffset(row.scrollLeft, period);

  if (offset !== row.scrollLeft) row.scrollLeft = offset;
}

/**
 * Lets the row of games scroll on in both directions (ADR 0011). It goes back to the first game when
 * the filter changes.
 */
export function useEndlessRow(count: number, filter: GameFilter): EndlessRow {
  const rowRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const isEndless = count > GAMES_IN_VIEW;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the first results must be in view
  useLayoutEffect(() => {
    if (rowRef.current) rowRef.current.scrollLeft = 0;
  }, [filter]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new filter starts at the first set
  useLayoutEffect(() => {
    const wrap = () => wrapRow(rowRef.current, count);

    wrap();
    // The copies appear when the tablet is turned to landscape.
    window.addEventListener("resize", wrap);

    return () => window.removeEventListener("resize", wrap);
  }, [count, filter]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onScroll = () => {
    const row = rowRef.current;

    if (!row || !isEndless) return;

    window.clearTimeout(timer.current);

    const isAtEnd =
      row.scrollLeft <= 0 || Math.ceil(row.scrollLeft + row.clientWidth) >= row.scrollWidth;

    // Moving the row earlier could stop a swipe, but at an end there is nothing left to stop.
    if (isAtEnd) wrapRow(row, count);
    else timer.current = window.setTimeout(() => wrapRow(rowRef.current, count), SETTLE_MS);
  };

  return { isEndless, rowRef, onScroll };
}
