# 0015. Tangram figures are stored as solutions

Date: 2026-12-27 · Status: accepted

## Context
Tangram is played by dragging and turning freely, but the arcade only knows taps. Its figures must be drawn by hand, and most can be composed in several ways.

## Decision
- A figure is one pose per piece. The outline is these pieces in one colour, so a figure can never be impossible.
- Positions are whole numbers a + b√2. Turning by 45° stays exact, and corners can be compared.
- All pieces lie on the board from the start, beside the figure and in true size. They can be put anywhere, also on each other. A first version with a tray, in which a piece only landed where it fits, felt too far from real pieces.
- A tap selects a piece, moves the selected one to a free place, or turns it. When it fits near the tap with a corner at a corner of the outline or of a fitting piece, it goes there. Hidden corners of the solution are not used, because they would give it away.
- Turning keeps the point the piece was put on, so that it does not wander off by going to corners.
- A piece fits when it lies on the figure and on no other piece. All pieces are convex, so shared areas are found by cutting. When all seven fit, they fill the figure, whichever way it is.
- The first version has 24 figures, eight per level. The levels follow the outline: many corners are easy, plain shapes are hard. A test lays every figure by tapping.
- There is no way to lose. A hint puts one piece as in the stored solution, and what lies in its way back beside the figure.

## Consequences
A new figure is one entry in `tangram-figures.constants.ts`. Published figures must keep their name and form, because open rounds refer to them. The figure is one large button, so without a pointer only hints can move pieces.
