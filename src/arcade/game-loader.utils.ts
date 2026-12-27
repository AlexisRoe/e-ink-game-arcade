import type { GameId } from "./catalog.constants";
import type { AnyGame } from "./game.types";

/**
 * One `import()` per game, so each becomes a file of its own. This is the only place
 * outside `src/games/` that may name a game file (ADR 0002).
 */
const IMPORTS: Readonly<Record<GameId, () => Promise<{ default: AnyGame }>>> = {
  beamline: () => import("@/games/beamline/beamline.game"),
  tangram: () => import("@/games/tangram/tangram.game"),
  tally: () => import("@/games/tally/tally.game"),
  "dungeon-master": () => import("@/games/dungeon-master/dungeon-master.game"),
  watershed: () => import("@/games/watershed/watershed.game"),
  "secret-word": () => import("@/games/secret-word/secret-word.game"),
  lair: () => import("@/games/lair/lair.game"),
  "harvest-king": () => import("@/games/harvest-king/harvest-king.game"),
  whodunit: () => import("@/games/whodunit/whodunit.game"),
  target: () => import("@/games/target/target.game"),
  allotments: () => import("@/games/allotments/allotments.game"),
  turncoat: () => import("@/games/turncoat/turncoat.game"),
  sonar: () => import("@/games/sonar/sonar.game"),
  minesweeper: () => import("@/games/minesweeper/minesweeper.game"),
  reversi: () => import("@/games/reversi/reversi.game"),
  mill: () => import("@/games/mill/mill.game"),
  blackout: () => import("@/games/blackout/blackout.game"),
  bridges: () => import("@/games/bridges/bridges.game"),
  memory: () => import("@/games/memory/memory.game"),
  "tic-tac-toe": () => import("@/games/tic-tac-toe/tic-tac-toe.game"),
};

/** Loads the code of a game; the browser keeps it, so later calls return at once. */
export async function loadGame(id: GameId): Promise<AnyGame> {
  return (await IMPORTS[id]()).default;
}
