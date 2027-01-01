# Changelog

All notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.1] - 2027-01-01

### Changed
- Maintenance: updated libraries and build tools. The games are unchanged.

## [1.0.0] - 2026-12-27

### Added
- **Dungeon Master:** eight scenarios with their own dungeon, waves, buildings and goal. Each one teaches an idea.
- **Dungeon Master:** rounds with 8 waves, or without end; an endless round counts the waves you beat.
- **Dungeon Master:** choose a master. The Necromancer has cheaper undead, but lightning only from an altar. The Warlord has tougher minions, but dearer traps.
- **Dungeon Master:** two new kinds of dungeon, a fork with separate ways to the treasure and to you, and a wide cavern.
- **Dungeon Master:** every mountain hides a trap, a scroll with more lightning and a voucher for a free building; the Necromancer finds a second voucher instead of the scroll.
- **Dungeon Master:** new traps: a ballista, a flame vent, a trapdoor and a door.
- **Dungeon Master:** the bomber, a minion that explodes when it falls.
- **Dungeon Master:** new rooms: a workshop that makes traps stronger, a prison whose heroes bring gold or life, and an altar that turns minions into lightning.
- **Dungeon Master:** new heroes: paladins ignore gold chests and ice, and archers shoot minions up to two tiles away, also beside the way.
- **Dungeon Master:** a golem or a king leads the last wave. Weak hits bounce off the golem, and heroes beside the king take his damage.
- **Dungeon Master:** lightning and the power of your master have pictures in the panel, and a tap explains lightning.
- **Dungeon Master:** the dungeon has a frame of stones, and the mountain goes on around it instead of empty space.
- **Ideas:** cards for Solitaire, Sudoku and Backgammon with a Deployed badge and a link to each app.
- **History:** the rounds of a game can be filtered by their settings, so that best values are compared fairly.

### Changed
- **Dungeon Master:** the last wave is now the strongest. On Hard, heroes are also tougher from the eighth wave on.
- **Dungeon Master:** on Hard, the gate cannot be closed during a wave.
- **Dungeon Master:** a round starts with 38 gold instead of 22, and every wave brings 5 instead of 8.
- **Dungeon Master:** every further dark wizard costs more than the one before.
- **Dungeon Master:** traps, minions and rooms have their own tabs, and the guide explains everything new in pictures.
- An open round of Dungeon Master cannot be continued, because its rules have changed. The history is kept.

## [0.8.0] - 2026-12-27

### Added
- **Beamline:** place mirrors, splitters, prisms and filters in the dark, then switch the light on to reach every detector but no dark sensor. A journey without a last stage brings new parts and harder random grids, which can always be solved. With hints, and single rounds in three levels.
- **Tangram:** lay the seven classic pieces until they fill the figure. 24 figures in three levels, with hints.

### Changed
- **Ideas:** Seven Pieces is no longer listed, because it is now Tangram.

## [0.7.0] - 2026-12-27

### Added
- **Tally:** find the tokens in a grid from the numbers at its rows and columns. Five levels from 6 × 6 to 14 × 14, marks for token, free and unsure, and always exactly one solution.
- **Settings:** a tab for Tally sets the level that new games start with.
- **Ideas:** four more cards: Stacker, Seven Pieces, Last Battery and Planet Patrol.

### Removed
- **Defender**, with its open round and its entries in the history. Tally takes its place.
- The category **Action**, which had no other game.

## [0.6.0] - 2026-12-27

### Added
- **Dungeon Master:** the dark wizard freezes, burns or throws plasma at random, and the necromancer raises defeated heroes as skeletons.
- **Dungeon Master:** the gate can be closed to keep new heroes out. Once the dungeon is empty, time stands still.

### Changed
- **Dungeon Master:** 12 waves follow each other as long as the gate is open, and you can build all the time. Some waves are many and weak, some few and strong, and not every wave is stronger than the last.
- **Dungeon Master:** a kitchen heals and a crypt revives during a wave, and then have to rest.
- **Dungeon Master:** a mine brings 3 to 9 gold per wave instead of always 3.
- **Dungeon Master:** removing a wounded minion or a robbed gold chest pays back less.
- An open round of Dungeon Master cannot be continued, because its rules have changed. The history is kept.

## [0.5.0] - 2026-12-27

### Changed
- **Start screen:** the row of games has no end any more. Scrolling left or right goes through all games and starts over.

## [0.4.1] - 2026-12-27

### Fixed
- The commit in the settings showed the branch name instead of the commit hash.

## [0.4.0] - 2026-12-27

### Added
- **Secret Word:** find a word with five letters in six guesses, with hints for every letter. Optionally, found letters must be used again.

### Changed
- **Ideas:** Word Desk no longer lists the guessing game that is now Secret Word.

### Removed
- **Siege**, with its open round and its entries in the history. Secret Word takes its place.

## [0.3.0] - 2026-12-27

### Added
- **Favourites:** mark games with a star.
- **Search:** a drawer that opens from the top finds games by name, and filters them by category, tag and favourites.
- **Gold chest** in Dungeon Master: a trap that lures all heroes onto a wrong way until they have emptied it.

### Fixed
- Heroes in Dungeon Master who came from a side path next to the throne could attack the master although they wanted to go elsewhere.

## [0.2.1] - 2026-12-27

### Changed
- **Dungeon Master** has a clearer picture on the start screen: a horned dungeon lord between two torches.

## [0.2.0] - 2026-12-27

### Added
- **Ideas:** eleven more cards: Deep Halls, Next Move, Nonograms, Pocket Crypt, Word Desk, Tile Runner, Street Prices, Pocket LCD, The Old Cave, Three Castles and Shadow Keep.

## [0.1.0] - 2026-12-27

### Added
- **Arcade** with eighteen games: Defender, Dungeon Master, Watershed, Siege, Lair, Harvest King, Whodunit, Target, Allotments, Turncoat, Sonar, Minesweeper, Reversi, Mill, Blackout, Bridges, Memory and Tic-Tac-Toe.
- **Ideas:** cards with further games that could be built.
- **Loaded when played:** the code of a game is only loaded when it is opened, and stored in the background for offline play.
- **One open round per game**, continued exactly where it was left.
- **Rules and options** per game, undo where it reveals nothing.
- **History** with name, result, score, moves and time, plus statistics per game.
- **Light and dark theme**, offline PWA in landscape that updates itself.
- **Help button** in Dungeon Master, which explains the rules in pictures.
