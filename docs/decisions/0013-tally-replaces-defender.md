# 0013. Tally replaces Defender and is solved by counting

Date: 2026-12-27 · Status: accepted

## Context
Defender changed the screen without end, which suits e-ink badly. In its place comes a grid whose rows and columns tell how many tokens they contain. With these numbers alone a random grid usually has several solutions, and the few with only one are very easy.

## Decision
- Defender is removed completely, like Siege (ADR 0010): its history entries are dropped when the history is read, and there is no migration. This supersedes the Defender part of ADR 0007. An idea card keeps the thought.
- The category "Action" goes too, because no other game belongs to it (ADR 0008).
- Some cells of Tally are given. The generator starts with all of them and takes away each one the solution does not need.
- The solver only counts: a line with all its tokens is free elsewhere, and a line with just enough open cells is full. That is enough to prove a single solution. If every line that is still open has both a token and a free cell among its open cells, one can walk from token to free cell along rows and columns until the way closes, and swapping along it gives a second solution.
- Grids that need too many given cells are thrown away.
- A number shows whether its line has as many tokens as it says, or more. It does not tell whether they are right.
- There are five levels up to 14 × 14, the largest grid whose cells can still be tapped well on a tablet.
- The settings have a tab for Tally with the level of new games. It shows and saves the same options as the Options button of the game, so there is one value and no new stored field. The tab loads the game when the settings are opened, not with the arcade (ADR 0002).

## Consequences
The puzzle stores its solution, and stored grids are solved again when they are read. A new rule for the tokens, such as "never next to each other", would need another solver.
