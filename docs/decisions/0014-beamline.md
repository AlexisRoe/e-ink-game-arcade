# 0014. Beamline is planned in the dark, and its grids close easier ways

Date: 2026-12-27 · Status: accepted

## Context
A puzzle in which light is led into detectors should be random, always solvable and hard enough to come back to. Turning mirrors that are already in place can be solved by trying, and light that follows every tap changes much of an e-ink screen. In a first version with four levels, the way could mostly be read off the straight lines, and after three rounds there was nothing new.

## Decision
- The player places parts from a stock. The light is only shown when it is switched on; the parts can be changed after that. Every try is counted, and undo cannot take one back.
- A prism gives solid, dashed and dotted light instead of colours. Each kind always bends in the same way. White light contains all three, so a filter makes one kind out of it.
- **Generator:** a grid is laid from its solution. No more parts than there are sources may stand on the light that is there without any part.
- **Closing other ways:** a solver looks for another way to win. Where only that way has light, a dark sensor or a wall is added, until it finds none. Some dark sensors are placed first, where one missing or wrongly turned part would send the light. So most of them punish a likely mistake.
- **Solver:** it follows the light and decides only cells that light reaches. A table with the fewest parts that light needs from anywhere to each detector cuts off hopeless branches. It leaves out that a placed part can turn a second beam. In a sample, 3 to 5 % of the grids therefore had a second way, more at expert level, and none had a part left over. That does no harm, because every way that works wins.
- It gives up after a number of positions, not after a time, like the opponents in ADR 0006.
- The puzzle stores its solution. Its parts are the stock, following its light once proves that a stored grid can be won, and hints use it.
- **Journey:** ten stages bring one new part at a time, later ones pick from the setups of a difficulty. There is no last stage. Single rounds of each difficulty are an option.
- **Stages in the arcade:** `create` gets the reached stage, and `nextStage` of a game says where a won round leads. The settings store the highest stage per game in a new field; a missing one means the first stage, so there is no migration.
- Asking for the solution ends the round as lost, so it leads to no new stage.

## Consequences
A new part needs a rule in `meet`, a picture and a stage. Other games can have stages with `nextStage` alone.
