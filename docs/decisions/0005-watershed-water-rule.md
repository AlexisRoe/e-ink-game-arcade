# 0005. Water in Watershed spreads to everything that is not higher

Date: 2026-12-27 · Status: accepted

## Context
In the first version water ran only to the lowest neighbour and stopped in every hollow, on random ground from 0 to 5. Playing it showed that sensible plans failed for no visible reason, and that hatching and numbers hid the landscape.

## Decision
- One rule: water spreads to every tile beside it that is not higher. It fills level ground and never comes up again.
- The land is smooth, 8 × 6 tiles with four levels. The spring lies on level 2, so only hills of level 3 hold the water back at first. Fields and village lie on level 0, so water that touches them always reaches them.
- Ground of the same height looks like one area: a strong line only marks a drop. Shade and a small number tell the height.
- Without a stone the rain always floods the village and leaves at least one field dry, so every land needs both a dam and a way.
- A search makes sure that one stone (easy) or two stones (normal) are not enough.
- After a failed rain the player goes on with the stones already placed.

## Consequences
A person can follow the water by eye before the rain. The search limits the level of difficulty: ruling out three stones would take too long on a tablet.
