/** Every game in display order. */
export const GAME_IDS = [
  "beamline",
  "tangram",
  "tally",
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

/** Every category in display order. A game has exactly one. */
export const CATEGORIES = {
  strategy: "Strategy",
  logic: "Logic",
  board: "Board",
  classics: "Classics",
} as const;

/** Category of a game. */
export type Category = keyof typeof CATEGORIES;

/** Every tag in display order. A game has one or more. */
export const TAGS = {
  quick: "Quick",
  long: "Long",
  "two-players": "Two players",
  numbers: "Numbers",
  medieval: "Medieval",
  defence: "Defence",
  deduction: "Deduction",
  planning: "Planning",
} as const;

/** Tag of a game. */
export type Tag = keyof typeof TAGS;

/** What the arcade shows about a game before its code is loaded. */
export interface CatalogEntry {
  /** Display name. */
  readonly name: string;
  /** What the game is about, in one sentence. */
  readonly description: string;
  /** What kind of game it is. */
  readonly category: Category;
  /** What else it can be found by. */
  readonly tags: readonly Tag[];
}

/** All games. Only this small part of a game is loaded at the start (ADR 0002). */
export const CATALOG: Readonly<Record<GameId, CatalogEntry>> = {
  beamline: {
    name: "Beamline",
    description: "Place mirrors and prisms in the dark, then light up every detector.",
    category: "logic",
    tags: ["planning"],
  },
  tangram: {
    name: "Tangram",
    description: "Turn and lay seven pieces until they fill the figure.",
    category: "logic",
    tags: ["quick"],
  },
  tally: {
    name: "Tally",
    description: "Find the tokens: every row and column tells how many it contains.",
    category: "logic",
    tags: ["numbers", "deduction"],
  },
  "dungeon-master": {
    name: "Dungeon Master",
    description: "Dig a dungeon, set traps and minions, and defend your treasure.",
    category: "strategy",
    tags: ["long", "medieval", "defence"],
  },
  watershed: {
    name: "Watershed",
    description: "Shape the land, let it rain, and water every field but not the village.",
    category: "logic",
    tags: ["planning"],
  },
  "secret-word": {
    name: "Secret Word",
    description: "Find the word with five letters in six guesses. Every guess gives hints.",
    category: "logic",
    tags: ["quick", "deduction"],
  },
  lair: {
    name: "Lair",
    description: "Find the order of fights that leaves you strong enough for the dragon.",
    category: "strategy",
    tags: ["medieval", "planning"],
  },
  "harvest-king": {
    name: "Harvest King",
    description: "Feed and defend your people, and finish the cathedral in ten years.",
    category: "strategy",
    tags: ["long", "numbers", "medieval"],
  },
  whodunit: {
    name: "Whodunit",
    description: "Murder at the manor: combine the clues and accuse the culprit.",
    category: "logic",
    tags: ["deduction"],
  },
  target: {
    name: "Target",
    description: "Combine the numbers with + − × ÷ until one is exactly the target.",
    category: "logic",
    tags: ["quick", "numbers"],
  },
  allotments: {
    name: "Allotments",
    description: "Divide the field into rectangles as large as their numbers.",
    category: "logic",
    tags: ["numbers"],
  },
  turncoat: {
    name: "Turncoat",
    description: "Chess solitaire: capture, and become what you captured.",
    category: "logic",
    tags: ["planning"],
  },
  sonar: {
    name: "Sonar",
    description: "Find three submarines in as few pings as you can.",
    category: "classics",
    tags: ["quick", "deduction"],
  },
  minesweeper: {
    name: "Minesweeper",
    description: "Clear the field without digging up a mine.",
    category: "classics",
    tags: ["quick", "numbers", "deduction"],
  },
  reversi: {
    name: "Reversi",
    description: "Trap discs between yours to turn them over. Most discs win.",
    category: "board",
    tags: ["two-players"],
  },
  mill: {
    name: "Mill",
    description: "Three men in a row close a mill and take a man of your opponent.",
    category: "board",
    tags: ["two-players"],
  },
  blackout: {
    name: "Blackout",
    description: "Put out all lights. Every tap also switches the tiles next to it.",
    category: "logic",
    tags: ["quick"],
  },
  bridges: {
    name: "Bridges",
    description: "Link all islands with the right number of bridges.",
    category: "logic",
    tags: ["numbers"],
  },
  memory: {
    name: "Memory",
    description: "Turn two cards at a time and find all pairs.",
    category: "classics",
    tags: ["quick"],
  },
  "tic-tac-toe": {
    name: "Tic-Tac-Toe",
    description: "Three in a row, against the tablet or a friend.",
    category: "board",
    tags: ["quick", "two-players"],
  },
};
