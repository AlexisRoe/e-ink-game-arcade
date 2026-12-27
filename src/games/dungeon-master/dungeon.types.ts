import type { Building, HeroKind, Level } from "./dungeon.constants";

/** What a tile is made of. Granite cannot be dug; a vein holds gold. */
export type Ground = "floor" | "rock" | "vein" | "granite";

/** The mountain of a round. */
export interface DungeonPuzzle {
  /** Level of difficulty. */
  readonly level: Level;
  /** What the tiles are made of at the start. */
  readonly grounds: readonly Ground[];
  /** Tile at which the heroes come in. */
  readonly entrance: number;
  /** Tile with the chests. */
  readonly treasure: number;
  /** Tile of the dungeon master. */
  readonly throne: number;
}

/** Something built on a tile. */
export interface Built {
  /** What it is. */
  readonly kind: Building;
  /** From 1 to the highest level; rooms stay at 1. */
  readonly level: number;
  /** Health of a minion, 0 when it has fallen in this raid, or of a gold chest. */
  readonly health: number;
}

/** A hero in the dungeon. */
export interface Hero {
  /** Number that stays the same during a raid. */
  readonly id: number;
  /** What it is. */
  readonly kind: HeroKind;
  /** Health left. */
  readonly health: number;
  /** Tile it stands on. */
  readonly at: number;
  /** Steps it is still stuck in tar. */
  readonly stuck: number;
  /** Carries a chest back to the entrance. */
  readonly hasChest: boolean;
}

/**
 * Changes the dungeon, opens the gate for the next raid, plays a step of it or the rest at once,
 * or strikes heroes on a tile with a bolt.
 */
export type DungeonAction =
  | { readonly type: "dig" | "fill" | "improve" | "remove" | "bolt"; readonly cell: number }
  | { readonly type: "build"; readonly cell: number; readonly kind: Building }
  | { readonly type: "open" | "step" | "finish" };

/** Position of a round. */
export interface DungeonState extends DungeonPuzzle {
  /** What is built, per tile. */
  readonly built: readonly (Built | null)[];
  /** Gold to spend. */
  readonly gold: number;
  /** Chests that are still there; a chest on its way out counts as gone. */
  readonly chests: number;
  /** Life of the master. */
  readonly life: number;
  /** Raids beaten back. */
  readonly raid: number;
  /** Heroes are in the dungeon. */
  readonly isRaided: boolean;
  /** Heroes in the dungeon in the order they came. */
  readonly heroes: readonly Hero[];
  /** Heroes of this raid that are still to come. */
  readonly queue: readonly HeroKind[];
  /** Steps of this raid. */
  readonly step: number;
  /** Bolts left in this raid. */
  readonly bolts: number;
  /** Changes of the dungeon in the whole round. */
  readonly works: number;
  /** Of these, the ones since the last raid; they can be taken back. */
  readonly newWorks: number;
}
