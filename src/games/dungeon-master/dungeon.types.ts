import type {
  Building,
  FindKind,
  HeroKind,
  Length,
  Level,
  Master,
  Shape,
} from "./dungeon.constants";

/** What a tile is made of. Granite cannot be dug; a vein holds gold. */
export type Ground = "floor" | "rock" | "vein" | "granite";

/** Something hidden in the rock, visible from the start. */
export interface Find {
  /** Tile it is in. */
  readonly cell: number;
  /** What it is. */
  readonly kind: FindKind;
}

/** The mountain of a round, and every rule that was chosen for it. */
export interface DungeonPuzzle {
  /** Version of the rules it was made for. */
  readonly rules: number;
  /** How many waves there are. */
  readonly length: Length;
  /** Shape of the way. */
  readonly shape: Shape;
  /** Who the player is. */
  readonly master: Master;
  /** Finds in the rock; in a state only those that are left. */
  readonly finds: readonly Find[];
  /** Name of the scenario, or null for a random mountain. */
  readonly scenario: string | null;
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
  /** Everything random in the round follows from it. */
  readonly seed: number;
}

/** Heroes of the same kind in a wave. */
export interface Group {
  /** What they are. */
  readonly kind: HeroKind;
  /** How many. */
  readonly count: number;
  /** Factor for their health and gold; 1 for ordinary heroes. */
  readonly strength: number;
  /** Another factor for their health only; 1 when it is missing. */
  readonly toughness?: number;
}

/** Something built on a tile. */
export interface Built {
  /** What it is. */
  readonly kind: Building;
  /** From 1 to the highest level; rooms stay at 1. */
  readonly level: number;
  /** Health of a minion, 0 when it has fallen, or of a gold chest. */
  readonly health: number;
  /** Clock at which a room or a necromancer can act again. */
  readonly readyAt: number;
  /** Heroes a prison holds. */
  readonly held: number;
}

/** A hero in the dungeon. */
export interface Hero {
  /** Number that stays the same as long as it is inside. */
  readonly id: number;
  /** What it is. */
  readonly kind: HeroKind;
  /** Health left. */
  readonly health: number;
  /** Health it came with. */
  readonly fullHealth: number;
  /** Gold for defeating it. */
  readonly gold: number;
  /** Tile it stands on. */
  readonly at: number;
  /** Steps it is still stuck in tar or ice. */
  readonly stuck: number;
  /** Stuck in ice. */
  readonly isFrozen: boolean;
  /** Clock from which it can be frozen again. */
  readonly thawedAt: number;
  /** Steps it still burns. */
  readonly burning: number;
  /** Damage per step while it burns. */
  readonly burnDamage: number;
  /** Carries a chest back to the entrance. */
  readonly hasChest: boolean;
  /** Fell through a trapdoor and will not do so again. */
  readonly hasFallen: boolean;
}

/** A skeleton raised by a necromancer. */
export interface Skeleton {
  /** Number that stays the same as long as it stands. */
  readonly id: number;
  /** Health left. */
  readonly health: number;
  /** Tile it stands on. */
  readonly at: number;
  /** Tile of its necromancer. */
  readonly from: number;
}

/** Changes the dungeon. */
export type WorkAction =
  | { readonly type: "dig" | "fill" | "improve" | "remove"; readonly cell: number }
  | { readonly type: "build"; readonly cell: number; readonly kind: Building };

/**
 * Uses a room: `ransom` and `trade` name the tile of a prison, `sacrifice` the one of the minion.
 */
export interface RoomAction {
  /** What is done. */
  readonly type: "ransom" | "trade" | "sacrifice";
  /** The tile. */
  readonly cell: number;
}

/**
 * Changes the dungeon, uses a room, opens or closes the gate, plays a step or the rest of a wave at once, or
 * strikes heroes on a tile with a bolt.
 */
export type DungeonAction =
  | WorkAction
  | RoomAction
  | { readonly type: "bolt"; readonly cell: number }
  | { readonly type: "open" | "close" | "step" | "finish" };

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
  /** Waves beaten back. */
  readonly beaten: number;
  /** New heroes can come in. */
  readonly isGateOpen: boolean;
  /** A wave has begun and is not beaten yet. */
  readonly isWave: boolean;
  /** Heroes in the dungeon in the order they came. */
  readonly heroes: readonly Hero[];
  /** Heroes of this wave that are still to come. */
  readonly queue: readonly Omit<Group, "count">[];
  /** Skeletons that fight for the master. */
  readonly skeletons: readonly Skeleton[];
  /** Defeated heroes that can still rise as skeletons. */
  readonly remains: number;
  /** Steps of the whole round. */
  readonly clock: number;
  /** Steps of this wave. */
  readonly step: number;
  /** Steps until the next wave comes. */
  readonly pause: number;
  /** Bolts left in this wave. */
  readonly bolts: number;
  /** Bolts per wave from scrolls, on top of the usual ones. */
  readonly extraBolts: number;
  /** The next building costs nothing. */
  readonly hasVoucher: boolean;
  /** All actions of the round, which storage limits. */
  readonly acts: number;
  /** Changes of the dungeon in the whole round. */
  readonly works: number;
  /** Of these, the ones since time last ran; they can be taken back. */
  readonly newWorks: number;
}
