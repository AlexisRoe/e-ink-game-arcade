/** Size of the mountain. */
export const MAP = { cols: 14, rows: 10 } as const;

/** Number of tiles. */
export const TILES = MAP.cols * MAP.rows;

/** Life of the dungeon master at the start. */
export const LIFE = 10;

/** Chests in the treasure chamber at the start. */
export const CHESTS = 5;

/** Lightning bolts per raid, and the damage of one. */
export const BOLTS = { perRaid: 2, damage: 6 } as const;

/** Damage the master does per step to the first hero next to the throne. */
export const MASTER_DAMAGE = 2;

/** Gold: at the start, after every raid, for a vein, and what digging and filling cost. */
export const GOLD = { start: 22, raid: 8, vein: 5, dig: 1, fill: 1 } as const;

/** Highest level of a trap or a minion. */
export const MAX_LEVEL = 3;

/** Tiles in every direction, also diagonally, in which a room helps the minions. */
export const ROOM_REACH = 2;

/** What rooms do: more damage in the arena, more gold from the mine. */
export const ROOM_EFFECT = { arena: 1, mine: 3 } as const;

/** Health per level a minion wins back after a raid without a kitchen. */
export const REST = 2;

/** Steps a hero is stuck in tar per level. */
export const TAR_STEPS = 1;

/** Points per chest and per life left at the end: 100 for a perfect defence. */
export const SCORES = { chest: 10, life: 5 } as const;

/** Traps on the floor or in the rock. The decoy is the gold chest that lures heroes (ADR 0009). */
export const TRAPS = ["spikes", "tar", "crossbow", "decoy"] as const;

/** Minions on the floor. */
export const MINIONS = ["goblin", "imp", "orc"] as const;

/** Rooms in the rock. */
export const ROOMS = ["kitchen", "arena", "crypt", "mine"] as const;

/** Everything that can be built. */
export const BUILDINGS = [...TRAPS, ...MINIONS, ...ROOMS] as const;

/** Kind of a trap. */
export type Trap = (typeof TRAPS)[number];

/** Kind of a minion. */
export type Minion = (typeof MINIONS)[number];

/** Kind of a room. */
export type Room = (typeof ROOMS)[number];

/** Kind of a building. */
export type Building = Trap | Minion | Room;

/** Gold for a building; traps and minions cost the same again per further level. */
export const COSTS: Readonly<Record<Building, number>> = {
  spikes: 4,
  tar: 3,
  crossbow: 7,
  decoy: 4,
  goblin: 4,
  imp: 7,
  orc: 9,
  kitchen: 7,
  arena: 9,
  crypt: 9,
  mine: 8,
};

/** What fights: damage per step and level, and how far it reaches. */
export const FIGHTERS: Readonly<
  Record<Minion | "spikes" | "crossbow", { readonly damage: number; readonly reach: number }>
> = {
  spikes: { damage: 2, reach: 0 },
  crossbow: { damage: 1, reach: 2 },
  goblin: { damage: 1, reach: 1 },
  imp: { damage: 2, reach: 2 },
  orc: { damage: 2, reach: 1 },
};

/** Health of a minion per level. */
export const MINION_HEALTH: Readonly<Record<Minion, number>> = { goblin: 17, imp: 6, orc: 28 };

/** Health of a gold chest per level. */
export const DECOY_HEALTH = 30;

/** Kinds of heroes. */
export type HeroKind = "warrior" | "thief" | "cleric" | "knight" | "champion";

/** What a hero can do. */
interface HeroPower {
  /** Health before the level of difficulty is applied. */
  readonly health: number;
  /** Damage per step to a minion or to the master. */
  readonly damage: number;
  /** Tiles per step. */
  readonly speed: number;
  /** Gold for defeating it. */
  readonly gold: number;
  /** Wants the treasure, or the head of the master. */
  readonly goal: "treasure" | "throne";
}

/** All heroes. */
export const HEROES: Readonly<Record<HeroKind, HeroPower>> = {
  warrior: { health: 6, damage: 1, speed: 1, gold: 1, goal: "treasure" },
  thief: { health: 4, damage: 1, speed: 2, gold: 2, goal: "treasure" },
  cleric: { health: 7, damage: 1, speed: 1, gold: 2, goal: "treasure" },
  knight: { health: 14, damage: 2, speed: 1, gold: 3, goal: "throne" },
  champion: { health: 45, damage: 4, speed: 1, gold: 10, goal: "throne" },
};

/** Health a cleric gives every other hero next to it per step. */
export const HEALING = 1;

/** Heroes per raid in the order they come. */
export const RAIDS: readonly (readonly (readonly [HeroKind, number])[])[] = [
  [["warrior", 3]],
  [["warrior", 5]],
  [
    ["thief", 3],
    ["warrior", 4],
  ],
  [
    ["knight", 2],
    ["warrior", 5],
  ],
  [
    ["warrior", 5],
    ["cleric", 2],
    ["thief", 4],
  ],
  [
    ["knight", 4],
    ["cleric", 2],
    ["warrior", 4],
  ],
  [
    ["thief", 6],
    ["knight", 4],
    ["cleric", 3],
  ],
  [
    ["knight", 3],
    ["champion", 1],
    ["cleric", 2],
    ["thief", 4],
  ],
];

/** Factor for the health of the heroes per level of difficulty. */
export const LEVELS = { easy: 1.6, normal: 2.2, hard: 2.8 } as const;

/** Level of difficulty. */
export type Level = keyof typeof LEVELS;
