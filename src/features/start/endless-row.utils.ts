/** Games that are in view at once: two rows of four. More are needed to scroll. */
export const GAMES_IN_VIEW = 8;

/** Room for rounded scroll positions, in pixels. */
const TOLERANCE = 1;

/**
 * The same view in the middle one of three equal sets of games.
 *
 * @param offset Scroll position, 0 at the start of the first set.
 * @param period Width of one set, with the gap after it.
 */
export function wrapOffset(offset: number, period: number): number {
  const start = period - TOLERANCE;
  const sets = Math.floor((offset - start) / period);

  return offset - sets * period;
}
