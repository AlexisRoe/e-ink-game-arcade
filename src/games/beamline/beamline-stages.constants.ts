import type { Mode, Part, SizeId } from "./beamline.utils";

/** A part of the stock, or a filter of any kind. */
export type StockPart = Part | "filter";

/** What a grid is made of. */
export interface Setup {
  /** Size of the grid. */
  readonly size: SizeId;
  /** Number of sources. */
  readonly sources: number;
  /** Walls that are there before easier ways are closed. */
  readonly walls: number;
  /** Mirrors that stand on the grid from the start. */
  readonly fixed: number;
  /** Parts the player gets. */
  readonly stock: readonly StockPart[];
  /** Number of detectors. */
  readonly detectors: number;
  /** Fewest and most dark sensors. */
  readonly darks: readonly [fewest: number, most: number];
  /** With a pair of portals, which the light must use. */
  readonly hasPortals: boolean;
  /** Fewest cells the light must cross; short ways are found at a glance. */
  readonly leastLight: number;
}

/** Values that most grids share. */
const BASE = { size: "medium", sources: 1, walls: 6, fixed: 1, hasPortals: false } as const;

/** The first stages: they bring one new part at a time, and use it twice. */
export const FIRST_STAGES: readonly Setup[] = [
  {
    ...BASE,
    size: "small",
    stock: ["mirror", "mirror", "splitter"],
    detectors: 2,
    darks: [0, 0],
    leastLight: 12,
  },
  {
    ...BASE,
    stock: ["mirror", "mirror", "mirror", "splitter"],
    detectors: 2,
    darks: [0, 0],
    leastLight: 16,
  },
  { ...BASE, stock: ["mirror", "mirror", "splitter"], detectors: 2, darks: [2, 4], leastLight: 14 },
  {
    ...BASE,
    stock: ["mirror", "mirror", "mirror", "splitter"],
    detectors: 2,
    darks: [2, 5],
    leastLight: 18,
  },
  { ...BASE, stock: ["mirror", "mirror", "prism"], detectors: 3, darks: [1, 4], leastLight: 16 },
  {
    ...BASE,
    stock: ["mirror", "mirror", "mirror", "prism"],
    detectors: 3,
    darks: [2, 5],
    leastLight: 20,
  },
  {
    ...BASE,
    stock: ["mirror", "mirror", "splitter"],
    detectors: 2,
    darks: [1, 4],
    hasPortals: true,
    leastLight: 16,
  },
  {
    ...BASE,
    stock: ["mirror", "mirror", "mirror", "prism"],
    detectors: 3,
    darks: [2, 5],
    hasPortals: true,
    leastLight: 20,
  },
  { ...BASE, stock: ["mirror", "splitter", "filter"], detectors: 2, darks: [1, 4], leastLight: 14 },
  {
    ...BASE,
    stock: ["mirror", "mirror", "splitter", "filter"],
    detectors: 2,
    darks: [2, 5],
    leastLight: 18,
  },
];

/** What is new at a stage. */
export const NEWS: Readonly<Record<number, string>> = {
  1: "Lead the light to every detector.",
  3: "New: dark sensors, the crossed squares. No light may touch them.",
  5: "New: the prism. It splits white light in three.",
  7: "New: portals, the double rings. Light goes in at one and out at the other.",
  9: "New: filters. They let one kind of light through and stop the others.",
};

/** What the later grids of a difficulty have in common, and the stocks they pick from. */
export interface Tier {
  /** One of these is picked for every grid. */
  readonly stocks: readonly (readonly StockPart[])[];
  /** Detectors of a grid with a prism, which has more light to use, and of one without. */
  readonly detectors: readonly [withPrism: number, without: number];
  /** Everything else; portals come and go. */
  readonly base: Omit<Setup, "stock" | "detectors" | "hasPortals">;
}

/** Difficulties of single rounds. */
type TierId = Exclude<Mode, "journey">;

/** The difficulties, also for the later stages of the journey. */
export const TIERS: Readonly<Record<TierId, Tier>> = {
  medium: {
    stocks: [
      ["mirror", "mirror", "splitter", "prism"],
      ["mirror", "mirror", "prism", "filter"],
      ["mirror", "mirror", "splitter", "filter"],
      ["mirror", "mirror", "mirror", "prism"],
    ],
    detectors: [3, 2],
    base: { ...BASE, darks: [2, 6], leastLight: 20 },
  },
  hard: {
    stocks: [
      ["mirror", "mirror", "mirror", "splitter", "prism"],
      ["mirror", "mirror", "mirror", "prism", "filter"],
      ["mirror", "mirror", "splitter", "prism", "filter"],
      ["mirror", "mirror", "mirror", "splitter", "filter"],
    ],
    detectors: [4, 3],
    base: { ...BASE, size: "large", darks: [3, 8], leastLight: 26 },
  },
  expert: {
    stocks: [
      ["mirror", "mirror", "mirror", "splitter", "prism"],
      ["mirror", "mirror", "mirror", "prism", "filter"],
      ["mirror", "mirror", "splitter", "prism", "filter"],
      ["mirror", "mirror", "mirror", "splitter", "filter"],
    ],
    detectors: [4, 3],
    base: { ...BASE, size: "large", sources: 2, darks: [4, 9], leastLight: 32 },
  },
};

/** First stage of each difficulty after the first stages; the last one has no end. */
export const TIER_STARTS: readonly (readonly [stage: number, tier: TierId])[] = [
  [26, "expert"],
  [16, "hard"],
  [1, "medium"],
];
