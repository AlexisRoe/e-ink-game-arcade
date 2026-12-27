# 0014. Beamline is planned in the dark and needs its whole stock

Date: 2026-12-27 · Status: accepted

## Context
A puzzle in which light is led into detectors should be random, always solvable and rather hard. Turning mirrors that are already in place can be solved by trying, and light that follows every tap changes much of an e-ink screen.

## Decision
- The player places parts from a stock. The light is only shown when it is switched on; the parts can be changed after that. Nobody loses, but every try is counted, and undo cannot take one back.
- A prism gives solid, dashed and dotted light instead of colours. Each kind always bends in the same way, also at a second prism.
- A grid is laid from its solution: parts go where light passes, and detectors where it ends.
- A solver follows the light and decides only the cells that light reaches, because a part in the dark is never needed. A grid is thrown away when it can be won with a part left over, or when it has too many solutions.
- Every level has a shortest length of light, and detectors stand in the farther half of their way. Otherwise many grids were solved at a glance.
- The solver gives up after a number of positions, not after a time, like the opponents in ADR 0006.
- Every level has more than mirrors: a splitter, a prism, or both. A first level with mirrors only looked as if the other parts were missing.
- The expert level has two sources and a splitter that stands on the grid. With a splitter in the stock as well, the search was too slow for a tablet.
- The puzzle stores its solution. Its parts are the stock, and following its light once proves that a stored grid can be won. Every other arrangement that lights all detectors wins too.

## Consequences
New parts only need a rule in `meet` and a picture. More than four parts in the stock need a faster solver.
