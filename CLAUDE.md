# CLAUDE.md

Guidance for Claude Code in this repository.

## Purpose
Offline-first PWA for e-ink tablets in landscape: an arcade of puzzle games. Sister projects: E-ink Solitaire (ADR 0001) and E-ink Backgammon. UI texts are English. Icon sources are in `logos/` (git-ignored).

## Commands
- `npm run dev` / `npm run build` / `npm run preview`
- `npm test` / `npm run test:watch` / `npm run coverage`; single file: `npx vitest run path/to/file.test.ts`
- `npm run typecheck`, `npm run lint`, `npm run lint:fix`, `npm run format`
- `npm run check:bundle`: after a build, checks that games are lazy and stored for offline use (ADR 0002)
- `npm run security`: npm audit + signature check
- `npm run screenshots`: README screenshots from a running `npm run preview` (needs Chrome); scenes come from `node scripts/make-scenes.mjs`
- `npm run balance`: simulated rounds of Dungeon Master, e.g. `npm run balance -- --level normal --plan "simple simple+wizard" --rounds 200` (ADR 0019)
- `npm run scenarios -- --write`: searches wins for the scenarios of Dungeon Master again after a change of its rules or numbers (ADR 0018)
- `npm run check`: lint + typecheck + tests with coverage + build + bundle check. Run before considering any change done.

Use `npm ci` to install, then `npm run prepare` once for the git hooks. Node version: `.nvmrc` (`nvm use`).

## Architecture
- React + TypeScript (strict) + Vite + vite-plugin-pwa + zustand (ADR 0001).
- `src/arcade/`: game contract, catalog and lazy loader; `src/games/<id>/`: one folder per game; `src/stores/`: game, history, settings with validated localStorage persistence (`src/storage/`); `src/features/`: start, game screen, shared board parts, dialogs; `src/app/`: composition.
- **Never import from `src/games/` outside of it**, except in `game-loader.utils.ts` and tests: it would load the game with the arcade (ADR 0002).
- A round is its puzzle plus its actions; the state is always replayed (ADR 0003). Every game has its own open round (ADR 0004).
- Components only render (plus local UI state); behaviour lives in hooks, calculations in pure `*.utils.ts`.
- No magic numbers or strings: name them as constants with JSDoc. SVG path data, `viewBox` and UI text stay inline.
- Persisted field names never change without a migration. Every action is persisted at once, because updates reload the app without a prompt.

## Adding a game
1. `src/games/<id>/`: `<id>.utils.ts` (pure rules and generator, with tests), `<id>-board.component.tsx`, `<id>.css`, `<id>.game.tsx` (default export made with `defineGame`).
2. Add it to `catalog.constants.ts` (with its category and tags, ADR 0008), `game-loader.utils.ts` and `game-art.component.tsx`.
3. Add a won round to `src/test/games.utils.ts`; the contract and store tests then cover it.

## UI rules
- Plain CSS with the theme tokens `--paper`, `--ink`, `--mid`, `--soft`, `--veil`; light is the default theme. Shared styles are in `src/styles/app.css`, styles of one game in its folder, prefixed with its class.
- SVG only through JSX; never `innerHTML` or `dangerouslySetInnerHTML`.
- No CSS transitions, fades, spinners or running clocks (e-ink). Cells are memoised on plain values, so a tap only changes the cells involved.
- Tap only: no dragging, long press or hover. Only the choice of games scrolls sideways, without a scrollbar. Use `ToolSwitch` when a tap can mean two things.
- In a row of buttons the main action (`className="pri"`) is always on the right.
- Dropdowns use `Dropdown` (`src/features/dialogs/dropdown.component.tsx`), never the native `<select>`.
- No information by colour or grey alone.

## File naming
Suffix states the purpose: `*.component.tsx`, `*.hook.ts`, `*.store.ts`, `*.utils.ts`, `*.constants.ts`, `*.config.ts`, `*.types.ts`, `*.game.tsx`, tests `*.test.ts(x)` co-located. Lowercase, dash-separated.

## Documentation
- JSDoc on every exported symbol (purpose, not internals). Comments only when necessary.
- Blank line before and after every control structure and before `return`, unless it is the first or last statement of its block. Returned JSX is exempt.
- Every architectural or tooling decision gets an ADR in `docs/decisions/NNNN-title.md`.
- User-visible changes go into `CHANGELOG.md` (Keep a Changelog, SemVer).

## Security
- Keep `public/_headers` CSP strict; no third-party origins, no `eval`.
- Pin exact dependency versions; justify new ones in an ADR. Pin GitHub Actions to SHAs.
- Never commit secrets, never bypass the hooks.

## Git and releases
- Feature branches and pull requests into `main`; Conventional Commits.
- Release: bump `package.json`, update `CHANGELOG.md`, write `docs/releases/vX.Y.Z.md`, merge, then tag the commit on `main` with `vX.Y.Z` and push the tag. The Release workflow publishes the document.
