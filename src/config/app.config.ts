/** How often an open app checks for a new version while online, in milliseconds. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** Maximum length of the name entered after a game. */
export const NAME_MAX_LENGTH = 5;

/**
 * Longest pause between two actions that counts as playing time, in milliseconds.
 * E-ink tablets often keep showing a page while nobody plays.
 */
export const MAX_COUNTED_PAUSE_MS = 5 * 60 * 1000;
