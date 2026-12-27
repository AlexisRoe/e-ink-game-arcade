# E-ink Game Arcade

Twenty games for e-ink tablets, in pure black and white: no colours, no fades, no dragging. The app is a Progressive Web App: after the first visit every game works offline, and it installs to the home screen in landscape and updates itself.

![Choice of games](screenshots/start.png)

## Games

| Game | What it is about |
| --- | --- |
| **Beamline** | Place mirrors, splitters, prisms and filters in the dark, then switch the light on: every detector needs its kind of light, and dark sensors must stay dark. An endless journey brings new parts and harder grids; single rounds have three levels. |
| **Tangram** | Turn and lay the seven classic pieces until they fill the figure. 24 figures in three levels, with hints and no way to lose. |
| **Tally** | Find the tokens in a grid: every row and column tells how many it contains. Mark cells as token, free or unsure. Five levels from 6 × 6 to 14 × 14, always with exactly one solution. |
| **Dungeon Master** | Tower defense from the other side: dig and fill the dungeon to lead the heroes astray, set traps from spikes to ballistas, station minions, and help them with rooms such as a kitchen, a workshop or a prison. A golem or a king leads the last wave. Choose 8 waves, 12 or no end, one of three masters, a corridor, a fork or a cavern, or play one of eight scenarios. Help explains it in pictures. |
| **Watershed** | Dig ways and raise dams with five stones, then let it rain and watch the water spread step by step to everything that is not higher. Water every field, but not the village. A failed plan can be changed. |
| **Secret Word** | Find an English word with five letters in six guesses. Black boxes, rings and lines show how close each guess was. Found letters can be made binding. |
| **Lair** | A mini dungeon crawler: every room and every cost is visible. Find the order of fights that leaves you strong enough for the dragon. |
| **Harvest King** | Rule for ten years: feed your people, hold off raids and finish the cathedral. The almanac shows what is coming. |
| **Whodunit** | Murder at the manor: combine the clues in a grid of notes, then accuse the culprit. |
| **Target** | Combine number tiles with + − × ÷ until one is exactly the target. Five targets per round, with hints. |
| **Allotments** | Divide a field into rectangles as large as their numbers. Four fields, also with hidden numbers. |
| **Turncoat** | Chess solitaire: every move captures, and your piece becomes what it captured, until one is left. |
| **Sonar** | Find three submarines from the distances your pings return, and beat the par. |
| **Minesweeper** | Three sizes, a safe first tap, and a switch between digging and flagging. |
| **Reversi** | Trap discs to turn them over, against the tablet at three strengths or for two. Also 6 × 6, or fewest discs win. |
| **Mill** | Nine Men's Morris, against the tablet at three strengths or for two. Also without jumping, or with six men. |
| **Blackout** | Put out all lights. Every tap also switches the tiles next to it. |
| **Bridges** | Link all islands with the right number of bridges. |
| **Memory** | 12, 20 or 30 cards. A wrong pair stays open until your next tap. |
| **Tic-Tac-Toe** | Against the tablet at three strengths, or for two. |

Every Beamline, Tally, Dungeon Master, Watershed, Lair, Harvest King, Whodunit, Target, Allotments, Turncoat, Blackout and Bridges round is random and can always be won, except for the endless rounds of Dungeon Master; its scenarios are made by hand. Tally and Whodunit never need guessing. Each game keeps its own open round, explains its rules, and has options. Games can be marked as favourites, searched by name, and filtered by category and tag. The history keeps results and statistics.

## More e-ink games

| Game | Play | Code |
| --- | --- | --- |
| **E-ink Solitaire:** Classic Solitaire, Spider and FreeCell | [solitaire.mnrv.cc](https://solitaire.mnrv.cc) | [e-ink-solitaire](https://github.com/AlexisRoe/e-ink-solitaire) |
| **Sudoku:** endless puzzles in three levels, and a daily one | [sudoku.mnrv.cc](https://sudoku.mnrv.cc) | [e-ink-sudoko](https://github.com/AlexisRoe/e-ink-sudoko) |
| **E-ink Backgammon:** for two players on one tablet | [backgammon.mnrv.cc](https://backgammon.mnrv.cc) | [e-ink-backgammon](https://github.com/AlexisRoe/e-ink-backgammon) |

## Screenshots

| | |
| --- | --- |
| ![Beamline](screenshots/beamline.png) **Beamline** | ![Tangram](screenshots/tangram.png) **Tangram** |
| ![Tally](screenshots/tally.png) **Tally** | ![Dungeon Master](screenshots/dungeon-master.png) **Dungeon Master** |
| ![Watershed](screenshots/watershed-rain.png) **Watershed:** it rains | ![Turncoat](screenshots/turncoat.png) **Turncoat** |
| ![Secret Word](screenshots/secret-word.png) **Secret Word** | ![Whodunit](screenshots/whodunit.png) **Whodunit** |
| ![Lair](screenshots/lair.png) **Lair** | ![Mill](screenshots/mill.png) **Mill** |
| ![Target](screenshots/target.png) **Target** | ![Reversi](screenshots/reversi.png) **Reversi** |
| ![Allotments](screenshots/allotments.png) **Allotments** | ![Harvest King](screenshots/harvest-king.png) **Harvest King** |
| ![Sonar](screenshots/sonar.png) **Sonar** | ![Minesweeper](screenshots/minesweeper.png) **Minesweeper** |
| ![Blackout](screenshots/blackout.png) **Blackout** | ![Bridges](screenshots/dark.png) **Bridges** in the dark theme |
| ![Memory](screenshots/memory.png) **Memory** | ![History](screenshots/history.png) **History** |

## Lazy games, offline

Each game is a file of its own that is only loaded when it is opened, so the arcade starts without any game code. In the background the service worker stores all games for offline play ([ADR 0002](docs/decisions/0002-lazy-games-and-precache.md)). `npm run check:bundle` guards both.

## Security by Design

- **Development:** exact dependency versions, `npm ci`, npm lifecycle scripts off, GitHub Actions pinned to commit SHAs, Dependabot with a 7-day cooldown. Git hooks scan every commit for secrets.
- **Pipelines:** separate workflows for lint, tests, build, security (dependency review, npm audit and signatures, gitleaks, zizmor) and CodeQL.
- **Delivery:** static files with a strict Content-Security-Policy: own origin only, no inline scripts, no `eval`, Trusted Types required ([`public/_headers`](public/_headers)).
- **Privacy:** no backend, no analytics, no third-party origin. Data stays in the browser's local storage and is validated when loaded.

Details: [SECURITY.md](SECURITY.md)

## Architecture

```
src/
  arcade/       game contract, catalog and lazy loader
  games/        one folder per game: pure rules and generator, board, styles
  stores/       open rounds, history and settings (zustand), persisted to localStorage
  storage/      localStorage access and type guards for untrusted data
  features/
    start/      choice of games
    game/       bar, screen and load errors around a loaded game
    board/      grid and tool switch shared by the games
    ideas/      cards for sister apps and further games
    dialogs/    menu, rules, options, settings, history, result
  hooks/        PWA auto update, Trusted Types policy, theme, play clock
  app/          composition
```

A round is stored as its puzzle and its list of actions; the state is always the result of replaying them ([ADR 0003](docs/decisions/0003-game-contract.md)).

## Development

Requirements: Node.js as in `.nvmrc` (24.17.0), npm and [gitleaks](https://github.com/gitleaks/gitleaks) (`brew install gitleaks`).

```sh
nvm use
npm ci
npm run prepare      # once: enable the git hooks
npm run dev          # development server (without service worker)
npm run check        # lint + typecheck + tests with coverage + build + bundle check
npm run security     # npm audit (high) + signature verification
npm run preview      # serve the production build, with offline support
npm run screenshots  # regenerate README screenshots (needs preview + Chrome)
```

Coding conventions and how to add a game are in [CLAUDE.md](CLAUDE.md), decisions in [docs/decisions](docs/decisions).

## License

[MIT](LICENSE)
