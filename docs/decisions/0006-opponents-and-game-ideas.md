# 0006. Opponents in the browser and a view for game ideas

Date: 2026-12-27 · Status: accepted

## Context
Three agents proposed twelve games, rated by replayability, variants, difficulty, e-ink fit and clarity of the goal. Lair, Reversi and Mill were built, and Target, Allotments and Harvest King after them. The other ideas should not be lost.

## Decision
- Reversi and Mill answer with a small alpha-beta search of their own. It is limited by the number of positions, not by time, so a slow tablet plays as well as a fast one.
- The answer appears together with the player's move. The board therefore marks the last move, and a line of text describes it.
- Both games have no undo, like Tic-Tac-Toe: undo takes back one action, which would only be the tablet's answer.
- Lair is worked out completely when it is created: the life at the start is what the best way needs, plus a margin per level. On the higher levels "always the cheapest fight" must fail.
- The remaining ideas are cards in a view of the app. It is loaded when it is opened, like a game.

## Consequences
Building an idea means removing its card from `ideas.constants.ts` and following "Adding a game" in CLAUDE.md.
