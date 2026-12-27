# 0003. Every game implements one contract and is stored as puzzle and actions

Date: 2026-12-27 · Status: accepted

## Context
E-ink Solitaire stores a game as its deck and its actions and replays them (its ADR 0002). This makes undo, small saves and the validation of untrusted data simple. The arcade needs the same for very different games.

## Decision
- A game exports one `GameModule` (`src/arcade/game.types.ts`) made with `defineGame`: options, `create`, `start`, `apply`, `outcome`, guards for stored data, figures, board and rules. All functions are pure.
- A round is its puzzle plus all actions; the state is always replayed. The stores know nothing about a single game.
- `respond` lets the tablet answer (Tic-Tac-Toe). Its answers are stored as actions too, so a replay never uses chance.
- `canUndo` is left out where undo would reveal something: Minesweeper, Memory, Sonar, and also Tic-Tac-Toe.
- Puzzles that could be unsolvable are built backward from a solution (Turncoat, Bridges, Watershed, Blackout). Watershed and Blackout also use a solver, so that no puzzle is too easy.
- Siege only uses roads on which a simple automatic player holds the castle. Whodunit only uses clues that a solver can follow without guessing.
- `retryActions` lets a lost round be tried again with the plan made so far (Watershed).

## Consequences
A new game needs a folder in `src/games/`, an entry in the catalog, the loader, the start picture and a won round in `src/test/games.utils.ts`; the contract tests then cover it. A change to the rules can invalidate stored rounds; such a change needs a new storage key or a migration.
