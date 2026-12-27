# 0015. Tangram figures are stored as solutions

Date: 2026-12-27 · Status: accepted

## Context
Tangram is played by dragging and turning freely, but the arcade only knows taps. Its figures must be drawn by hand, and most can be composed in several ways.

## Decision
- A figure is one pose per piece. The outline is these pieces in one colour, so a figure can never be impossible.
- Positions are whole numbers a + b√2. Turning by 45° stays exact, and corners can be compared.
- A tap lays the chosen piece where one of its corners meets a corner of the outline or of a laid piece, as near to the tap as possible. Hidden corners of the solution are not used, because they would give it away.
- A piece must lie on the figure and on no other piece. All pieces are convex, so shared areas are found by cutting. When all seven lie, they fill the figure, whichever way it is.
- The first version has 24 figures, eight per level. The levels follow the outline: many corners are easy, plain shapes are hard. A test lays every figure by tapping.
- There is no way to lose. A hint lays one piece as in the stored solution and removes what lies in its way.

## Consequences
A new figure is one entry in `tangram-figures.constants.ts`. Published figures must keep their name and form, because open rounds refer to them. The figure is one large button, so without a pointer only hints can lay pieces.
