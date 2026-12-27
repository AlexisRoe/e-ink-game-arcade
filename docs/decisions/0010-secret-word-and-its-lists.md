# 0010. Secret Word replaces Siege and brings its own word lists

Date: 2026-12-27 · Status: accepted

## Context
The arcade had two tower defense games, Siege and Dungeon Master, but no word game. A guessing game needs words that work offline, have a free licence and are fair to find.

## Decision
- Siege is removed completely. Its id is no longer known, so its history entries are dropped when the history is read. There is no migration.
- Secret Word has two lists in `secret-word-list.constants.ts`, loaded with the game only (ADR 0002). The 745 secret words are common ones, chosen for this app. As guesses, all words with five letters of ENABLE are accepted too, a word list in the public domain.
- The puzzle stores the word itself, not its place in the list, so the lists can grow.
- The hints differ in shape (full box, ring, line), not in grey.
- No undo, because a guess reveals something. Letters that are typed but not guessed are not stored.

## Consequences
A word that was ever accepted as a guess must stay in one of the lists, or stored rounds that contain it are dropped. Another language needs lists of its own.
