/** Every game in display order. */
export const GAME_IDS = [
  "defender",
  "dungeon-master",
  "watershed",
  "secret-word",
  "lair",
  "harvest-king",
  "whodunit",
  "target",
  "allotments",
  "turncoat",
  "sonar",
  "minesweeper",
  "reversi",
  "mill",
  "blackout",
  "bridges",
  "memory",
  "tic-tac-toe",
] as const;

/** Name of a game in code, storage and file names. */
export type GameId = (typeof GAME_IDS)[number];

/** What the arcade shows about a game before its code is loaded. */
export interface CatalogEntry {
  /** Display name. */
  readonly name: string;
  /** What the game is about, in one sentence. */
  readonly description: string;
}

/** All games. Only this small part of a game is loaded at the start (ADR 0002). */
export const CATALOG: Readonly<Record<GameId, CatalogEntry>> = {
  defender: {
    name: "Defender",
    description: "Fly over the planet, shoot the invaders and save its people.",
  },
  "dungeon-master": {
    name: "Dungeon Master",
    description: "Dig a dungeon, set traps and minions, and defend your treasure.",
  },
  watershed: {
    name: "Watershed",
    description: "Shape the land, let it rain, and water every field but not the village.",
  },
  "secret-word": {
    name: "Secret Word",
    description: "Find the word with five letters in six guesses. Every guess gives hints.",
  },
  lair: {
    name: "Lair",
    description: "Find the order of fights that leaves you strong enough for the dragon.",
  },
  "harvest-king": {
    name: "Harvest King",
    description: "Feed and defend your people, and finish the cathedral in ten years.",
  },
  whodunit: {
    name: "Whodunit",
    description: "Murder at the manor: combine the clues and accuse the culprit.",
  },
  target: {
    name: "Target",
    description: "Combine the numbers with + − × ÷ until one is exactly the target.",
  },
  allotments: {
    name: "Allotments",
    description: "Divide the field into rectangles as large as their numbers.",
  },
  turncoat: {
    name: "Turncoat",
    description: "Chess solitaire: capture, and become what you captured.",
  },
  sonar: { name: "Sonar", description: "Find three submarines in as few pings as you can." },
  minesweeper: { name: "Minesweeper", description: "Clear the field without digging up a mine." },
  reversi: {
    name: "Reversi",
    description: "Trap discs between yours to turn them over. Most discs win.",
  },
  mill: {
    name: "Mill",
    description: "Three men in a row close a mill and take a man of your opponent.",
  },
  blackout: {
    name: "Blackout",
    description: "Put out all lights. Every tap also switches the tiles next to it.",
  },
  bridges: { name: "Bridges", description: "Link all islands with the right number of bridges." },
  memory: { name: "Memory", description: "Turn two cards at a time and find all pairs." },
  "tic-tac-toe": {
    name: "Tic-Tac-Toe",
    description: "Three in a row, against the tablet or a friend.",
  },
};
