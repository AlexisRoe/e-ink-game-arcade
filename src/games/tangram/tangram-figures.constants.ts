import type { LevelId } from "./tangram.utils";

/** How a piece lies: its turn, 1 when it is flipped, and its exact position. */
export type PoseRow = readonly [
  turn: number,
  isFlipped: 0 | 1,
  a: number,
  b: number,
  c: number,
  d: number,
];

/** A figure, given by one way to compose it. Its outline is all pieces together. */
export interface Figure {
  /** What it shows. */
  readonly name: string;
  /** How hard it is: the fewer corners its outline has, the harder. */
  readonly level: LevelId;
  /** One row per piece, in the order of `PIECES`. */
  readonly rows: readonly PoseRow[];
}

/**
 * All figures by the name they are stored with. A figure that has been published must not
 * change, because open rounds would no longer fit.
 */
export const FIGURES: Readonly<Record<string, Figure>> = {
  cat: {
    name: "Cat",
    level: "easy",
    rows: [
      [0, 0, -2, 0, 0, 2],
      [4, 0, 2, 0, 4, 2],
      [6, 0, 2, 0, 4, 2],
      [7, 0, 0, 0, 0, 0],
      [3, 0, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 0],
      [6, 0, 2, 2, 4, 2],
    ],
  },
  swan: {
    name: "Swan",
    level: "easy",
    rows: [
      [5, 0, 0, 0, 0, 0],
      [1, 0, 0, 2, 0, -2],
      [2, 0, 0, 4, 0, -2],
      [2, 0, -2, -2, -4, -2],
      [4, 0, 0, 4, 0, -2],
      [0, 0, -2, -2, -4, -2],
      [5, 1, 2, -2, 0, -2],
    ],
  },
  fish: {
    name: "Fish",
    level: "easy",
    rows: [
      [1, 0, 0, 0, 0, 0],
      [5, 0, 0, 0, 0, 4],
      [2, 0, 0, 2, 0, 0],
      [5, 0, 0, 4, 0, 2],
      [1, 0, 0, 4, 0, 2],
      [1, 0, 0, 3, 0, 1],
      [2, 0, 0, 1, 0, 3],
    ],
  },
  rabbit: {
    name: "Rabbit",
    level: "easy",
    rows: [
      [0, 0, 0, 0, 2, 0],
      [4, 0, 4, 0, 6, 0],
      [6, 0, 4, 0, 6, 0],
      [5, 0, 4, 2, 6, 0],
      [4, 0, 0, 0, 6, 0],
      [0, 0, 0, 0, 0, 0],
      [7, 0, 0, 0, 0, 0],
    ],
  },
  boat: {
    name: "Boat",
    level: "easy",
    rows: [
      [4, 0, 4, 0, 0, 0],
      [6, 0, 6, 0, 0, 0],
      [5, 0, 4, 0, 2, 0],
      [4, 0, 6, 0, 2, 0],
      [0, 0, 8, 0, 0, 0],
      [0, 0, 6, 0, 0, 0],
      [1, 1, 0, 0, 0, 0],
    ],
  },
  rocket: {
    name: "Rocket",
    level: "easy",
    rows: [
      [0, 0, 0, 0, 0, 0],
      [4, 0, 4, 0, 4, 0],
      [1, 0, 2, 0, -2, 0],
      [4, 0, 0, 0, 4, 0],
      [6, 0, 4, 0, 4, 0],
      [0, 0, 0, 0, 4, 0],
      [1, 1, 2, 0, 4, 0],
    ],
  },
  tree: {
    name: "Tree",
    level: "easy",
    rows: [
      [1, 0, 0, 0, 2, 0],
      [1, 0, 0, 0, 2, 2],
      [1, 0, 0, 0, 0, 0],
      [4, 0, 1, 0, 6, 4],
      [6, 0, 1, 0, 6, 4],
      [0, 0, -1, 0, 2, 4],
      [7, 0, -3, 0, 6, 4],
    ],
  },
  candle: {
    name: "Candle",
    level: "easy",
    rows: [
      [3, 0, 0, 2, 0, 2],
      [7, 0, 0, 0, 0, 4],
      [2, 0, 0, 2, 0, 0],
      [3, 0, 0, 1, 0, 5],
      [1, 0, 0, 1, 0, 5],
      [1, 0, 0, 1, 0, -2],
      [6, 0, 0, 2, 0, 6],
    ],
  },
  house: {
    name: "House",
    level: "normal",
    rows: [
      [6, 0, 0, 0, 0, 0],
      [4, 0, 0, 0, 0, 0],
      [1, 0, 1, 0, 0, 0],
      [0, 0, -1, 0, 0, 0],
      [2, 0, 3, 0, 0, 0],
      [0, 0, -3, 0, 0, 0],
      [6, 1, 2, 0, -2, 0],
    ],
  },
  runner: {
    name: "Runner",
    level: "normal",
    rows: [
      [7, 0, 0, -2, 0, 2],
      [3, 0, 0, 0, 0, 4],
      [0, 0, 0, 0, 0, 4],
      [1, 0, 0, 2, 0, 4],
      [3, 0, 0, -2, 0, 6],
      [1, 0, 0, 0, 0, -2],
      [0, 0, 0, 0, 0, 0],
    ],
  },
  dog: {
    name: "Dog",
    level: "normal",
    rows: [
      [0, 0, 0, 0, 0, 0],
      [2, 0, 8, 0, 0, 0],
      [1, 0, 4, 0, 0, 0],
      [4, 0, 0, 0, 0, 0],
      [4, 0, 2, 0, -2, 0],
      [0, 0, 0, 0, -2, 0],
      [7, 0, 6, 0, 0, 0],
    ],
  },
  bird: {
    name: "Bird",
    level: "normal",
    rows: [
      [5, 0, 0, 0, 0, 0],
      [6, 0, 0, -2, 0, -2],
      [7, 0, 0, 2, 0, -2],
      [5, 0, 0, -4, 0, -2],
      [1, 0, 0, 0, 0, 2],
      [1, 0, 0, -3, 0, -3],
      [2, 0, 0, 0, 0, 0],
    ],
  },
  camel: {
    name: "Camel",
    level: "normal",
    rows: [
      [0, 0, 0, 0, 0, 0],
      [2, 0, 8, 0, 0, 0],
      [1, 0, -4, 0, -4, 0],
      [4, 0, 4, 0, 0, 0],
      [6, 0, 4, 0, 0, 0],
      [0, 0, -2, 0, 0, 0],
      [5, 1, 0, 0, 0, 0],
    ],
  },
  teapot: {
    name: "Teapot",
    level: "normal",
    rows: [
      [0, 0, 0, 0, 0, 0],
      [4, 0, 4, 0, 4, 0],
      [3, 0, 6, 0, 2, 0],
      [4, 0, 2, 0, 0, 0],
      [6, 0, 2, 0, 0, 0],
      [1, 0, 2, 0, -2, -2],
      [5, 0, 0, 0, 4, 0],
    ],
  },
  arrow: {
    name: "Arrow",
    level: "normal",
    rows: [
      [4, 0, 0, 0, 0, 0],
      [6, 0, 0, 0, 0, 0],
      [1, 0, 0, 0, 6, 0],
      [0, 0, -1, 0, 2, 0],
      [4, 0, 1, 0, 6, 0],
      [0, 0, -1, 0, 0, 0],
      [3, 1, 1, 0, 2, 0],
    ],
  },
  bridge: {
    name: "Bridge",
    level: "normal",
    rows: [
      [0, 0, 0, 0, 0, 0],
      [2, 0, 8, 0, 0, 0],
      [1, 0, 4, 0, -2, 0],
      [0, 0, 0, 0, -2, 0],
      [2, 0, 6, 0, -2, 0],
      [0, 0, 6, 0, -2, 0],
      [7, 0, 0, 0, 0, 0],
    ],
  },
  square: {
    name: "Square",
    level: "hard",
    rows: [
      [1, 0, 0, 2, 0, 2],
      [3, 0, 0, 2, 0, 2],
      [2, 0, 0, 4, 0, 0],
      [5, 0, 0, 2, 0, 2],
      [7, 0, 0, 3, 0, 3],
      [1, 0, 0, 3, 0, 1],
      [0, 0, 0, 0, 0, 0],
    ],
  },
  triangle: {
    name: "Triangle",
    level: "hard",
    rows: [
      [0, 0, 4, 0, 0, 0],
      [0, 0, 0, 0, 4, 0],
      [5, 0, 2, 0, 2, 0],
      [4, 0, 4, 0, 2, 0],
      [6, 0, 0, 0, 4, 0],
      [0, 0, 2, 0, 2, 0],
      [1, 0, 0, 0, 0, 0],
    ],
  },
  rectangle: {
    name: "Rectangle",
    level: "hard",
    rows: [
      [0, 0, 0, 0, 0, 0],
      [2, 0, 8, 0, 0, 0],
      [1, 0, 4, 0, 0, 0],
      [4, 0, 4, 0, 4, 0],
      [6, 0, 6, 0, 4, 0],
      [0, 0, 4, 0, 2, 0],
      [3, 0, 4, 0, 2, 0],
    ],
  },
  parallelogram: {
    name: "Parallelogram",
    level: "hard",
    rows: [
      [0, 0, 4, 0, 0, 0],
      [2, 0, 4, 0, 0, 0],
      [1, 0, 8, 0, 0, 0],
      [4, 0, 8, 0, 4, 0],
      [6, 0, 10, 0, 4, 0],
      [0, 0, 8, 0, 2, 0],
      [3, 0, 8, 0, 2, 0],
    ],
  },
  trapezium: {
    name: "Trapezium",
    level: "hard",
    rows: [
      [0, 0, 4, 0, 0, 0],
      [4, 0, 4, 0, 4, 0],
      [1, 0, 8, 0, 0, 0],
      [4, 0, 8, 0, 4, 0],
      [6, 0, 10, 0, 4, 0],
      [0, 0, 8, 0, 2, 0],
      [3, 0, 8, 0, 2, 0],
    ],
  },
  hexagon: {
    name: "Hexagon",
    level: "hard",
    rows: [
      [0, 0, 0, 0, 0, 0],
      [4, 0, 4, 0, 4, 0],
      [5, 0, 2, 0, 6, 0],
      [4, 0, 4, 0, 6, 0],
      [6, 0, 4, 0, 4, 0],
      [0, 0, 4, 0, 4, 0],
      [1, 0, 4, 0, 0, 0],
    ],
  },
  pentagon: {
    name: "Pentagon",
    level: "hard",
    rows: [
      [4, 0, 4, 0, 4, 0],
      [6, 0, 4, 0, 4, 0],
      [5, 0, 4, 0, 6, 0],
      [4, 0, 8, 0, 6, 0],
      [6, 0, 2, 0, 6, 0],
      [0, 0, 0, 0, 4, 0],
      [3, 0, 8, 0, 4, 0],
    ],
  },
  "letter-t": {
    name: "Letter T",
    level: "hard",
    rows: [
      [0, 0, 4, 0, 0, 0],
      [4, 0, 6, 0, 6, 0],
      [3, 0, 4, 0, 4, 0],
      [2, 0, 4, 0, 0, 0],
      [4, 0, 8, 0, 2, 0],
      [0, 0, 0, 0, 0, 0],
      [1, 0, 2, 0, 0, 0],
    ],
  },
};
