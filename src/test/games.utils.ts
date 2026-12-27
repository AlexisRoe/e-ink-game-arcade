import type { GameId } from "@/arcade/catalog.constants";
import type { AnyGame, GameModule } from "@/arcade/game.types";
import { cleanOptions } from "@/arcade/options.utils";
import allotments from "@/games/allotments/allotments.game";
import {
  create as createAllotments,
  solve as solveAllotments,
} from "@/games/allotments/allotments.utils";
import beamline from "@/games/beamline/beamline.game";
import { partOf } from "@/games/beamline/beamline.utils";
import { create as createBeamline } from "@/games/beamline/beamline-create.utils";
import blackout from "@/games/blackout/blackout.game";
import { create as createBlackout, solve as solveBlackout } from "@/games/blackout/blackout.utils";
import bridges from "@/games/bridges/bridges.game";
import { create as createBridges } from "@/games/bridges/bridges.utils";
import {
  autoPlay as autoPlayDungeon,
  create as createDungeon,
} from "@/games/dungeon-master/dungeon-create.utils";
import dungeonMaster from "@/games/dungeon-master/dungeon-master.game";
import harvestKing from "@/games/harvest-king/harvest-king.game";
import { create as createHarvestKing } from "@/games/harvest-king/harvest-king-create.utils";
import lair from "@/games/lair/lair.game";
import { create as createLair, solution as solveLair } from "@/games/lair/lair-create.utils";
import memory from "@/games/memory/memory.game";
import { create as createMemory } from "@/games/memory/memory.utils";
import mill from "@/games/mill/mill.game";
import {
  apply as applyMill,
  type MillAction,
  type MillPuzzle,
  type MillState,
  movesOf,
  start as startMill,
} from "@/games/mill/mill.utils";
import { respond as respondMill } from "@/games/mill/mill-ai.utils";
import minesweeper from "@/games/minesweeper/minesweeper.game";
import {
  apply as applyMines,
  create as createMines,
  start as startMines,
} from "@/games/minesweeper/minesweeper.utils";
import reversi from "@/games/reversi/reversi.game";
import {
  apply as applyReversi,
  legalCells,
  type ReversiPuzzle,
  type ReversiState,
  start as startReversi,
} from "@/games/reversi/reversi.utils";
import { respond as respondReversi } from "@/games/reversi/reversi-ai.utils";
import secretWord from "@/games/secret-word/secret-word.game";
import { create as createSecretWord } from "@/games/secret-word/secret-word.utils";
import sonar from "@/games/sonar/sonar.game";
import { solve } from "@/games/sonar/sonar.utils";
import tally from "@/games/tally/tally.game";
import { create as createTally } from "@/games/tally/tally.utils";
import tangram from "@/games/tangram/tangram.game";
import { create as createTangram, solutionOf as solveTangram } from "@/games/tangram/tangram.utils";
import target from "@/games/target/target.game";
import { create as createTarget } from "@/games/target/target.utils";
import ticTacToe from "@/games/tic-tac-toe/tic-tac-toe.game";
import turncoat from "@/games/turncoat/turncoat.game";
import { create as createTurncoat } from "@/games/turncoat/turncoat.utils";
import watershed from "@/games/watershed/watershed.game";
import { create as createWatershed, stepsOf } from "@/games/watershed/watershed.utils";
import whodunit from "@/games/whodunit/whodunit.game";
import { create as createWhodunit, truth } from "@/games/whodunit/whodunit.utils";
import { useGameStore } from "@/stores/game.store";
import { seededRandom } from "./random.utils";

/** Every game by name. */
export const GAMES: Readonly<Record<GameId, AnyGame>> = {
  beamline,
  tangram,
  tally,
  "dungeon-master": dungeonMaster,
  watershed,
  "secret-word": secretWord,
  lair,
  "harvest-king": harvestKing,
  whodunit,
  target,
  allotments,
  turncoat,
  sonar,
  minesweeper,
  reversi,
  mill,
  blackout,
  bridges,
  memory,
  "tic-tac-toe": ticTacToe,
};

/** A puzzle with actions that win it. */
export interface Win {
  puzzle: unknown;
  actions: readonly unknown[];
}

/** Cells to dig so that only mines are left. */
function digAll(seed: number): Win {
  const puzzle = createMines("small", seededRandom(seed));
  let state = startMines(puzzle);
  const actions = [];

  for (const cell of [40, ...puzzle.order]) {
    const action = { type: "dig", cell } as const;

    if (state.open[cell] || state.mines?.[cell]) continue;

    const next = applyMines(state, action);

    if (!next) continue;

    state = next;
    actions.push(action);
  }

  return { puzzle, actions };
}

/** Plays rounds of a board game, black well and white at random, until black wins. */
function winAsBlack<State extends { turn: 1 | 2 | null }, Action>(
  begin: State,
  answer: (state: State) => Action,
  step: (state: State, action: Action) => State | null,
  isWon: (state: State) => boolean,
): Action[] {
  while (true) {
    const actions: Action[] = [];
    let state = begin;

    while (state.turn !== null) {
      const action = answer(state);
      state = step(state, action) as State;
      actions.push(action);
    }

    if (isWon(state)) return actions;
  }
}

/** First guesses in Secret Word. */
const SECRET_WORD_OPENERS = ["crane", "moist", "bulge"];

/** Stages of Beamline that are tried; its own tests also try the later ones. */
const BEAMLINE_STAGES = 10;

/** One won round per game. */
export const WINS: Readonly<Record<GameId, (seed: number) => Win>> = {
  beamline: (seed) => {
    const puzzle = createBeamline("journey", 1 + (seed % BEAMLINE_STAGES), seededRandom(seed));
    const taps = puzzle.solution.flatMap(({ cell, piece }) => {
      const tap = { type: "tap", cell, part: partOf(piece) };

      return piece.endsWith("down") ? [tap, tap] : [tap];
    });

    return { puzzle, actions: [...taps, { type: "light" }] };
  },
  tangram: (seed) => {
    const puzzle = createTangram("all", seededRandom(seed));

    return {
      puzzle,
      actions: solveTangram(puzzle.figure).map((pose, piece) => ({
        type: "place",
        piece,
        ...pose,
      })),
    };
  },
  tally: (seed) => {
    const puzzle = createTally("1", seededRandom(seed));

    return {
      puzzle,
      actions: puzzle.tokens
        .filter((cell) => !puzzle.given.includes(cell))
        .map((cell) => ({ type: "token", cell })),
    };
  },
  "dungeon-master": (seed) => {
    const puzzle = createDungeon({ level: "easy" }, seededRandom(seed));

    return { puzzle, actions: autoPlayDungeon(puzzle).actions };
  },
  watershed: (seed) => {
    const { puzzle, solution } = createWatershed("easy", seededRandom(seed));
    const heights = [...puzzle.heights];

    for (const { type, cell } of solution) {
      heights[cell] = (heights[cell] ?? 0) + (type === "raise" ? 1 : -1);
    }

    // The last step finds no new tile and ends the rain.
    const flows = stepsOf(heights, puzzle.spring).map(() => ({ type: "flow" }));

    return { puzzle, actions: [...solution, { type: "rain" }, ...flows] };
  },
  "secret-word": (seed) => {
    const puzzle = createSecretWord(false, seededRandom(seed));

    return { puzzle, actions: [...SECRET_WORD_OPENERS, puzzle.word] };
  },
  lair: (seed) => {
    const puzzle = createLair("knight", "easy", seededRandom(seed));

    return { puzzle, actions: solveLair(puzzle) };
  },
  reversi: (seed) => {
    const random = seededRandom(seed);
    const puzzle: ReversiPuzzle = { size: 6, level: "friend", goal: "most", human: 1 };
    const answer = (state: ReversiState) => {
      const cells = legalCells(state.size, state.cells, state.turn ?? 1);

      return state.turn === 1
        ? (respondReversi({ ...state, level: "medium", human: 2 }, random) as number)
        : (cells[random(cells.length)] as number);
    };

    return {
      puzzle,
      actions: winAsBlack(
        startReversi(puzzle),
        answer,
        applyReversi,
        (state) => reversi.outcome(state) === "won",
      ),
    };
  },
  mill: (seed) => {
    const random = seededRandom(seed);
    const puzzle: MillPuzzle = { board: "nine", level: "friend", human: 1 };
    const answer = (state: MillState) => {
      const moves = movesOf(state.board, state.points, state.hands[1], 2);

      return state.turn === 1
        ? (respondMill({ ...state, level: "easy", human: 2 }, random) as MillAction)
        : (moves[random(moves.length)] as MillAction);
    };

    return {
      puzzle,
      actions: winAsBlack(startMill(puzzle), answer, applyMill, ({ winner }) => winner === 1),
    };
  },
  whodunit: (seed) => {
    const puzzle = createWhodunit(4, seededRandom(seed));

    return {
      puzzle,
      actions: [
        ...puzzle.roomOf.map((col, row) => ({
          type: "note",
          block: "suspect-room",
          row,
          col,
          note: "yes",
        })),
        { type: "accuse", ...truth(puzzle) },
      ],
    };
  },
  target: (seed) => {
    const puzzle = createTarget("normal", false, seededRandom(seed));

    return {
      puzzle,
      actions: puzzle.tasks.flatMap(({ solution }) =>
        solution.map((step) => ({ type: "combine", ...step })),
      ),
    };
  },
  allotments: (seed) => {
    const puzzle = createAllotments("small", false, seededRandom(seed));

    return {
      puzzle,
      actions: (solveAllotments(puzzle) ?? []).map((cells) => ({
        type: "fence",
        from: cells[0],
        to: cells.at(-1),
      })),
    };
  },
  "harvest-king": (seed) => {
    const puzzle = createHarvestKing("normal", 10, seededRandom(seed));

    return { puzzle, actions: puzzle.solution };
  },
  turncoat: (seed) => {
    const { puzzle, solution } = createTurncoat(7, seededRandom(seed));

    return { puzzle, actions: solution };
  },
  sonar: () => ({ puzzle: { subs: [10, 40, 77], par: 12 }, actions: solve([10, 40, 77]) }),
  minesweeper: digAll,
  blackout: (seed) => {
    const puzzle = createBlackout(3, seededRandom(seed));

    return { puzzle, actions: solveBlackout(puzzle) ?? [] };
  },
  bridges: (seed) => {
    const { puzzle, solution } = createBridges("small", seededRandom(seed));

    return {
      puzzle,
      actions: solution.flatMap((count, link) => new Array<number>(count).fill(link)),
    };
  },
  memory: (seed) => {
    const puzzle = createMemory(12, seededRandom(seed));

    return {
      puzzle,
      actions: puzzle.deck.flatMap((picture, card) => {
        const twin = puzzle.deck.indexOf(picture, card + 1);

        return twin < 0 ? [] : [card, twin];
      }),
    };
  },
  "tic-tac-toe": () => ({ puzzle: { level: "easy", first: "X" }, actions: [0, 3, 1, 4, 2] }),
};

/** Plays actions until the game is over; throws when one of them is illegal. */
export function playAll<Puzzle, Action, State>(
  game: GameModule<Puzzle, Action, State>,
  puzzle: Puzzle,
  actions: readonly Action[],
): { state: State; played: Action[] } {
  let state = game.start(puzzle);
  const played: Action[] = [];

  for (const action of actions) {
    if (game.outcome(state)) break;

    const next = game.apply(state, action);

    if (next === null) throw new Error(`illegal: ${JSON.stringify(action)}`);

    state = next;
    played.push(action);
  }

  return { state, played };
}

/** A won round without its last action, as it is stored. */
export function almostWon(id: GameId, seed = 1) {
  const game = GAMES[id];
  const { puzzle, actions } = WINS[id](seed);
  const { played } = playAll(game, puzzle, actions);

  return {
    last: played.at(-1),
    saved: {
      options: cleanOptions(game, {}),
      puzzle,
      actions: played.slice(0, -1),
      playedMs: 60_000,
      status: "playing",
      entry: null as number | null,
    },
  };
}

/** Stores a round and opens its game like a start of the app. */
export function openSaved(id: GameId, saved: unknown): void {
  localStorage.setItem(`arcade_game_${id}_v1`, JSON.stringify(saved));
  localStorage.setItem("arcade_active_v1", JSON.stringify(id));
  useGameStore.getState().load();
}
