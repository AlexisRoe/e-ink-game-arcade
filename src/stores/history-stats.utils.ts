import type { HistoryEntry } from "./history.store";

/** Statistics over a list of games. */
export interface HistoryStats {
  /** Recorded games. */
  played: number;
  /** Games that could be won, which are all but the endless ones. */
  winnable: number;
  /** Won games. */
  won: number;
  /** Share of won games among those that could be won, in percent, rounded. */
  winRate: number;
  /** Highest score of a won or an endless game with points, or null. */
  bestScore: number | null;
  /** Shortest playing time of a won game in milliseconds, or null. */
  bestTime: number | null;
  /** Fewest moves of a won game, or null. */
  fewestMoves: number | null;
  /** Games won in a row up to the latest game; a draw does not end the row. */
  currentStreak: number;
  /** Most games won in a row. */
  longestStreak: number;
}

/** Whole in percent. */
const PERCENT = 100;

/** Picks the best of `values` with `better`, or null when there are none. */
function best(values: number[], better: (...values: number[]) => number): number | null {
  return values.length ? better(...values) : null;
}

/** Statistics over `entries`, which are ordered oldest first. */
export function historyStats(entries: readonly HistoryEntry[]): HistoryStats {
  const winnable = entries.filter((entry) => !entry.isEndless);
  const wins = winnable.filter((entry) => entry.result === "won");
  const scored = entries.filter((entry) => entry.isEndless || entry.result === "won");
  const scores = scored.flatMap((entry) => (entry.score === null ? [] : [entry.score]));
  let currentStreak = 0;
  let longestStreak = 0;

  for (const { result } of winnable) {
    if (result === "won") currentStreak++;
    else if (result !== "draw") currentStreak = 0;

    longestStreak = Math.max(longestStreak, currentStreak);
  }

  return {
    played: entries.length,
    winnable: winnable.length,
    won: wins.length,
    winRate: winnable.length ? Math.round((wins.length / winnable.length) * PERCENT) : 0,
    bestScore: best(scores, Math.max),
    bestTime: best(
      wins.map((entry) => entry.playedMs),
      Math.min,
    ),
    fewestMoves: best(
      wins.map((entry) => entry.moves),
      Math.min,
    ),
    currentStreak,
    longestStreak,
  };
}
