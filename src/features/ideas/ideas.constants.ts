/** Highest rating of an idea. */
export const BEST_RATING = 5;

/** A game that could be built. */
export interface Idea {
  /** Working title. */
  readonly name: string;
  /** Kind of game. */
  readonly kind: string;
  /** What the player does and what wins. */
  readonly play: string;
  /** Ways to change it. */
  readonly variants: string;
  /** What could go wrong. */
  readonly risk: string;
  /** Replayability, variants and difficulty range, from 1 to {@link BEST_RATING}. */
  readonly ratings: readonly [replayability: number, variants: number, difficulty: number];
}

/** An idea that was built as an app of its own. */
export interface DeployedGame extends Pick<Idea, "name" | "kind" | "play" | "variants"> {
  /** Address of the app, without the protocol. */
  readonly host: string;
}

/** Sister apps in display order. The addresses are spelled as they are deployed. */
export const DEPLOYED: readonly DeployedGame[] = [
  {
    name: "Solitaire",
    kind: "Card games",
    play: "Sort the cards by suit from ace to king. Tap a card, then one of the places it can go.",
    variants: "Classic, Spider with one to four suits, and FreeCell with 32000 numbered deals.",
    host: "solitaire.mnrv.cc",
  },
  {
    name: "Sudoku",
    kind: "Number puzzle",
    play: "Fill the grid so that every row, column and box holds each number once. Notes help with the harder ones.",
    variants: "Three levels, a daily puzzle, and hints that name the technique.",
    host: "sudoko.mnrv.cc",
  },
  {
    name: "Backgammon",
    kind: "Board game for two",
    play: "Bring all your checkers home and off the board first. Tap a checker, and every point it can reach is marked.",
    variants: "With or without the doubling cube, and the Jacoby rule.",
    host: "backgammon.mnrv.cc",
  },
];

/** Ideas in display order: the best rated first. */
export const IDEAS: readonly Idea[] = [
  {
    name: "Deep Halls",
    kind: "Roguelike, after Rogue, Hack and NetHack",
    play: "Explore a dungeon of letters and symbols that is new every time. Nothing moves until you do. Fetch the amulet from the lowest floor; death is final.",
    variants: "Classes, unknown potions and scrolls, pets, a daily dungeon.",
    risk: "The deepest game here: many rules, and long rounds to save and replay.",
    ratings: [5, 5, 5],
  },
  {
    name: "Next Move",
    kind: "Tactics, after Into the Breach",
    play: "Arrows on an 8 × 8 grid show what every enemy will do next. Push and pull them into water, walls and each other before they hit your towns.",
    variants: "Other squads, new hazards, bonus goals, larger waves.",
    risk: "Many arrows on one small grid can be hard to read.",
    ratings: [5, 4, 5],
  },
  {
    name: "Nonograms",
    kind: "Picture puzzle, after Mario's Picross",
    play: "The numbers at the edge tell how many cells in a row are filled. Work out every row and column until a picture appears.",
    variants: "5 × 5 to 20 × 20, random grids, marked mistakes, a picture album.",
    risk: "Large grids need small cells, and good pictures must be drawn by hand.",
    ratings: [5, 4, 5],
  },
  {
    name: "Pocket Crypt",
    kind: "Small roguelike, after Brogue and Pixel Dungeon",
    play: "A dungeon crawler for ten minutes, with bold icons instead of letters. Every tap is one step, one blow or one find. Get out alive with the treasure.",
    variants: "Heroes, weapons with their own reach, keys and vaults, floor themes.",
    risk: "Close to Deep Halls and Lair: build one roguelike first.",
    ratings: [5, 4, 4],
  },
  {
    name: "Word Desk",
    kind: "Word games: crossword, word search, anagrams",
    play: "Fill a crossword, find hidden words or sort mixed letters. All without distraction.",
    variants: "Each of the three could be a game, daily words, other languages.",
    risk: "Needs word lists and clues with a free licence, and letter keys on the screen.",
    ratings: [4, 5, 4],
  },
  {
    name: "Stacker",
    kind: "Falling blocks, after Tetris",
    play: "Choose a column and a turn, and the piece lands at once. Full rows vanish. Keep the pile low for as long as you can.",
    variants: "Preview of three pieces, a spare place, rising ground, a target per level.",
    risk: "Without the falling there is no hurry, so it needs another kind of pressure.",
    ratings: [5, 4, 4],
  },
  {
    name: "Tile Runner",
    kind: "Tile puzzle, after Lode Runner and Chip's Challenge",
    play: "Collect everything on the level and reach the exit. Dig holes, push blocks and find keys, while the guards take one step for each of yours.",
    variants: "Ladders or a view from above, ice, switches, a level editor.",
    risk: "Good levels take long to design, and random ones must be proven solvable.",
    ratings: [3, 5, 5],
  },
  {
    name: "Six Ports",
    kind: "Trading game",
    play: "Buy cheap, sail to the next port and sell dear. Reach the target fortune before the days run out. All prices are known.",
    variants: "Festivals, larger ships, tolls, delivery contracts.",
    risk: "The table of prices could look like a spreadsheet.",
    ratings: [4, 4, 4],
  },
  {
    name: "Street Prices",
    kind: "Trading game, after Drug Wars and Dope Wars",
    play: "Thirty days, a loan and a coat with few pockets. Buy low, travel, sell high, and pay your debt before the interest eats you. For five minutes.",
    variants: "Police raids, rumours, a bank, bigger pockets, harmless goods.",
    risk: "Close to Six Ports, but with luck and hidden prices. The theme is not for children.",
    ratings: [4, 4, 3],
  },
  {
    name: "Poker Squares",
    kind: "Card game",
    play: "Place 25 cards one by one in a 5 × 5 grid. Rows and columns count as poker hands. Beat the tablet, which gets the same cards.",
    variants: "See three cards ahead, a spare place, other scores.",
    risk: "One bad card at the end can decide the round.",
    ratings: [4, 3, 3],
  },
  {
    name: "Rust",
    kind: "Early computer game",
    play: "Robots step towards you after every move. Make them crash into each other, and save your three jumps for emergencies.",
    variants: "Fast robots, pits, an exit, fewer jumps.",
    risk: "Much changes in every turn, which is hard on e-ink.",
    ratings: [4, 4, 3],
  },
  {
    name: "Last Battery",
    kind: "Shooter in turns, after Space Invaders",
    play: "Rows of attackers come one step closer with every turn. Move, shoot or take cover behind walls that crumble, before they reach the ground.",
    variants: "Other formations, armour, a few special shots, endless waves.",
    risk: "Many figures change in every turn, which is hard on e-ink.",
    ratings: [3, 4, 3],
  },
  {
    name: "Planet Patrol",
    kind: "Side scroller in steps, after Defender",
    play: "Fly over a small round planet, stop the raiders and bring its people home before they are carried away.",
    variants: "In turns only, other ships, fuel, a map of the whole planet.",
    risk: "The whole screen changes with every step. An earlier version left the arcade for that reason.",
    ratings: [3, 3, 4],
  },
  {
    name: "Pocket LCD",
    kind: "LCD games, after Game & Watch",
    play: "A drawn scene in which only a few black figures jump from place to place. Catch those who jump from the fire, or the drops of oil.",
    variants: "Fire, oil, octopus: one scene each. Turns, slow or fast.",
    risk: "Made of speed and timing. In turns it must become a puzzle to stay fun.",
    ratings: [3, 4, 3],
  },
  {
    name: "Yacht Dice",
    kind: "Dice game",
    play: "Roll five dice up to three times, keep the good ones and fill a score sheet. The tablet plays with the same dice.",
    variants: "Bonus, fixed order of the boxes, three columns.",
    risk: "Mostly luck, and the score sheet is dense.",
    ratings: [4, 3, 2],
  },
  {
    name: "The Old Cave",
    kind: "Text adventure, after Zork and Colossal Cave",
    play: "Read where you are and tap what to do: words in the text, ways and things you carry. A map draws itself as you explore. Bring home all treasures.",
    variants: "Several stories, a limited lamp, hints, a score for few moves.",
    risk: "Much text to write, and a solved story is rarely played again.",
    ratings: [2, 3, 3],
  },
  {
    name: "Decant",
    kind: "Sorting puzzle",
    play: "Pour between jars until every jar holds only one kind. Only equal kinds go on top of each other.",
    variants: "One empty jar, jars of different sizes.",
    risk: "Made for colours: with many symbols it gets noisy.",
    ratings: [3, 2, 3],
  },
  {
    name: "Three Castles",
    kind: "Exploration, after Adventure for the Atari 2600",
    play: "Search simple rooms for keys, a sword and the chalice, and bring it home. You carry one thing at a time, and the dragons follow you step by step.",
    variants: "Things in random places, a dark maze, a thieving bat.",
    risk: "Walking through empty rooms gets dull when it is done tap by tap.",
    ratings: [3, 3, 2],
  },
  {
    name: "Shadow Keep",
    kind: "Point and click, after Shadowgate and Déjà Vu",
    play: "Every room is a drawn picture seen through your eyes. Tap to look, take, open and use. Solve the riddles before your last torch burns out.",
    variants: "A castle, a detective story, no deaths, hints.",
    risk: "Needs dozens of good drawings, and riddles are only new once.",
    ratings: [1, 3, 3],
  },
];
