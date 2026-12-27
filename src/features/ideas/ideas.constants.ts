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

/** Ideas in display order: the best rated first, and Sudoku last. */
export const IDEAS: readonly Idea[] = [
  {
    name: "Six Ports",
    kind: "Trading game",
    play: "Buy cheap, sail to the next port and sell dear. Reach the target fortune before the days run out. All prices are known.",
    variants: "Festivals, larger ships, tolls, delivery contracts.",
    risk: "The table of prices could look like a spreadsheet.",
    ratings: [4, 4, 4],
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
    name: "Yacht Dice",
    kind: "Dice game",
    play: "Roll five dice up to three times, keep the good ones and fill a score sheet. The tablet plays with the same dice.",
    variants: "Bonus, fixed order of the boxes, three columns.",
    risk: "Mostly luck, and the score sheet is dense.",
    ratings: [4, 3, 2],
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
    name: "Sudoku",
    kind: "Number puzzle",
    play: "Fill the grid so that every row, column and box holds each number once. Notes help with the harder ones.",
    variants: "6 × 6, diagonals, irregular boxes, sums.",
    risk: "Not original: there are many good ones already.",
    ratings: [5, 5, 5],
  },
];
