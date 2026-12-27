# 0011. Endless row of games

Date: 2026-12-27 · Status: accepted

## Context
The row of games had a start and an end. The last games were far away, although they are next to the first ones when the row is a circle.

## Decision
- The row holds three equal sets: the games, and a copy before and after them. It starts at the middle set.
- When the row stands still, it moves by the width of one set back to the middle set. The view is the same before and after, so nothing changes on screen. It does not move during a swipe, which could stop it, except at the very end of a copy.
- Copies can be tapped like the games. They are hidden from screen readers and left out of the tab order, so every game is there once.
- Up to eight games fit on the screen. A filter that leaves no more than that shows no copies, and the row does not scroll.
- On narrow screens the games are below each other, and the copies are hidden.

Drawing only the columns in view and moving them along was rejected: a fast swipe would show empty places on a slow tablet.

## Consequences
The start screen renders three cards per game. A new game needs nothing extra.
