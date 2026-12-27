# 0008. Categories, tags and favourites

Date: 2026-12-27 · Status: accepted

## Context
Eighteen games in one row that scrolls sideways are hard to overlook, and scrolling is slow on e-ink.

## Decision
- Every game has exactly one category and one or more tags. Both are typed and part of the catalog, so the filter needs no game code (ADR 0002) and a new game cannot be added without them.
- All conditions must be met: search, category, tag and favourites. The search only looks at names and ignores case, spaces and hyphens.
- Favourites are a field of the settings. A missing field means none, so stored settings need no migration.
- Search and filters are in a drawer that opens from the top with the Search button, so they take no space from the games. It is not modal: the games below follow every change. While a filter is set, the button is inverted and shows the number of games.
- The filter is kept in memory: it survives a visit to a game, but a new start, also after an update, shows every game.

## Consequences
A category or tag without a game would be a dead end; a test checks that there is none.
