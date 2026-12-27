# 0004. Every game keeps its own open round

Date: 2026-12-27 · Status: accepted

## Context
E-ink Solitaire has one open game that must be given up before another one is chosen. In an arcade, people switch between games.

## Decision
- Each game stores its open round under its own key `arcade_game_<id>_v1`. The arcade shows Continue on these games.
- `arcade_active_v1` holds the game on screen, so the app opens where it was left.
- Leaving keeps the round. A round without a move is dropped, so changed options apply to the next one.
- A broken or illegal save only drops the round of that game.

## Consequences
Whether a save is valid is only known once the game is loaded: Continue can, after tampering, lead to a new round.
