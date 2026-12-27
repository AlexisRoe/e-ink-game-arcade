# 0002. Games are loaded when played, and stored for offline use in the background

Date: 2026-12-27 · Status: accepted

## Context
The arcade grows with every game, but its start should stay small. At the same time every game must work offline.

## Decision
Running code and storing code are separate things:
- **Running:** every game is a file of its own behind one `import()` in `src/arcade/game-loader.utils.ts`. `React.lazy` and `Suspense` (`src/arcade/lazy-game.utils.tsx`) load it when its board, rules or options are opened. The arcade itself only knows the catalog: name and one sentence per game.
- **Storing:** the service worker precaches all files, also those of the games, after the arcade is on screen. After the first visit even a game that was never opened starts offline.
- While a game loads, a still text is shown, no spinner. If loading fails, `LoadBoundary` offers to go back or to reload.
- `scripts/check-bundle.mjs` runs after the build, locally and in CI. It fails when game code is loaded with the arcade or a file is missing from the offline storage.

Rejected: storing a game only once it was played. It saves a few kilobytes, but a game could then be missing on the road, or after an update.

## Consequences
Code outside `src/games/` must not import from it, except for the loader and tests. Before the background download is complete, a game that was never opened cannot start offline.
