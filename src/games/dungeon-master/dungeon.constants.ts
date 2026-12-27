/** Version of the rules. A round of another version is dropped, because its replay would differ. */
export const RULES = 2;

/** Lengths of a round, as they are stored. */
export const LENGTHS = ["8", "12", "endless"] as const;

/** Length of a round. */
export type Length = (typeof LENGTHS)[number];

/** Shapes of the way through the mountain. */
export const SHAPES = ["corridor", "fork", "cavern"] as const;

/** Shape of the way. */
export type Shape = (typeof SHAPES)[number];

/** Dungeon masters to play as. Their powers are in `dungeon-masters.constants.ts`. */
export const MASTERS = ["classic", "necromancer", "warlord"] as const;

/** A dungeon master. */
export type Master = (typeof MASTERS)[number];

/** Things hidden in the rock: a trap, one more lightning per wave, or a building for nothing. */
export const FIND_KINDS = ["trap", "scroll", "voucher"] as const;

/** Kind of a find. */
export type FindKind = (typeof FIND_KINDS)[number];

/**
 * Finds per mountain, the tiles to dig from the floor to one, itself included, the level of a found
 * trap, and the gold for a voucher while another one is still unused.
 */
export const FINDS = { count: 3, distance: 3, trapLevel: 2, spareVoucher: 8 } as const;

/** Size of the mountain. */
export const MAP = { cols: 14, rows: 10 } as const;

/** Number of tiles. */
export const TILES = MAP.cols * MAP.rows;

/** Life of the dungeon master at the start. */
export const LIFE = 10;

/** Chests in the treasure chamber at the start. */
export const CHESTS = 5;

/** Lightning bolts per wave, and the damage of one. */
export const BOLTS = { perWave: 2, damage: 6 } as const;

/** Damage the master does per step to the first hero next to the throne. */
export const MASTER_DAMAGE = 2;

/** Gold: at the start, after every wave, for a vein, and what digging and filling cost. */
export const GOLD = { start: 38, wave: 5, vein: 5, dig: 1, fill: 1 } as const;

/** Highest level of a trap or a minion. */
export const MAX_LEVEL = 3;

/** Tiles in every direction, also diagonally, in which a room helps the minions. */
export const ROOM_REACH = 2;

/** More damage per level next to an arena. */
export const ARENA_DAMAGE = 1;

/** Least and most gold a mine brings after a wave. */
export const MINE_GOLD = { least: 3, most: 9 } as const;

/** Steps a room rests after it has healed or revived. */
export const COOLDOWNS = { kitchen: 12, crypt: 15 } as const;

/** Share of its health below which a minion calls for the kitchen during a fight. */
export const HUNGRY = 0.5;

/** Health per level a minion wins back after a wave. */
export const REST = 2;

/** Steps a hero is stuck in tar per level. */
export const TAR_STEPS = 1;

/** Points per chest and per life left at the end: 100 for a perfect defence. */
export const SCORES = { chest: 10, life: 5 } as const;

/** Traps on the floor or in the rock. The decoy is the gold chest that lures heroes (ADR 0009). */
export const TRAPS = [
  "spikes",
  "tar",
  "crossbow",
  "decoy",
  "ballista",
  "vent",
  "trapdoor",
  "door",
] as const;

/** Minions on the floor. */
export const MINIONS = ["goblin", "imp", "orc", "wizard", "necromancer", "bomber"] as const;

/** Rooms in the rock. */
export const ROOMS = ["kitchen", "arena", "crypt", "mine", "workshop", "prison", "altar"] as const;

/** Traps that are set into the rock beside the way. */
export const WALL_WEAPONS = ["crossbow", "ballista", "vent"] as const satisfies readonly Trap[];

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

/**
 * Gold for a building before the master and the rules of the economy change it (`priceOf`); traps
 * and minions cost the same again per further level.
 */
export const COSTS: Readonly<Record<Building, number>> = {
  spikes: 4,
  tar: 3,
  crossbow: 7,
  decoy: 4,
  ballista: 9,
  vent: 8,
  trapdoor: 6,
  door: 4,
  goblin: 4,
  imp: 7,
  orc: 9,
  wizard: 10,
  necromancer: 12,
  bomber: 5,
  kitchen: 7,
  arena: 9,
  crypt: 9,
  mine: 8,
  workshop: 12,
  prison: 10,
  altar: 8,
};

/**
 * Gold a new wizard costs on top of its price: for the first ones, by the number of wizards that
 * are already there, and how much more for each one after them.
 */
export const WIZARD_EXTRA = { first: [0, 3, 9, 20], further: 20 } as const;

/** What fights: damage per step and level, and how far it reaches. */
export const FIGHTERS: Readonly<
  Record<
    Exclude<Minion, "necromancer" | "bomber"> | "spikes" | "crossbow",
    { readonly damage: number; readonly reach: number }
  >
> = {
  spikes: { damage: 2, reach: 0 },
  crossbow: { damage: 1, reach: 2 },
  goblin: { damage: 1, reach: 1 },
  imp: { damage: 2, reach: 2 },
  orc: { damage: 2, reach: 1 },
  wizard: { damage: 1, reach: 2 },
};

/** Damage of a ballista per level to everybody in its line, and the steps from shot to shot. */
export const BALLISTA = { damage: 2, every: 2 } as const;

/** Fire of a flame vent: damage per level, how far it reaches, how long it burns, and its rest. */
export const VENT = { damage: 2, reach: 1, burning: 3, rest: 6 } as const;

/** Steps a trapdoor rests per level after somebody fell. */
export const TRAPDOOR_REST = [0, 8, 6, 4] as const;

/** Health of a door per level. */
export const DOOR_HEALTH = 30;

/** Blast of a falling bomber: damage per level, and how far it reaches. */
export const BLAST = { damage: 12, reach: 1 } as const;

/** More damage of a trap next to a workshop, whatever its level is. */
export const WORKSHOP_DAMAGE = 1;

/** Heroes a prison holds, gold for each, and the prisoners that are traded for lives. */
export const PRISON = { most: 2, ransom: 3, trade: 2, life: 1 } as const;

/** Lightning per level of a sacrificed minion, the health share it needs, and the altar's rest. */
export const ALTAR = { bolts: 3, health: 0.5, rest: 6 } as const;

/** Health of a minion per level. */
export const MINION_HEALTH: Readonly<Record<Minion, number>> = {
  goblin: 17,
  imp: 6,
  orc: 28,
  wizard: 12,
  necromancer: 4,
  bomber: 4,
};

/** Spells of the dark wizard. Each one is as likely as the others. */
export const SPELLS = ["freeze", "burn", "plasma"] as const;

/**
 * What the spells do: steps a hero is frozen and then safe from it, steps it burns, and how many
 * times the damage of the wizard plasma does to everybody on a tile.
 */
export const SPELL = { frozen: 1, thawed: 3, burning: 3, plasma: 3 } as const;

/** Skeletons of a necromancer: their health and damage, and the steps between two of them. */
export const SKELETON = { health: 6, damage: 1, every: 3 } as const;

/** Most skeletons of a necromancer at a time, per level. */
export const SKELETONS_MOST = [0, 3, 4, 5] as const;

/** Most defeated heroes whose remains stay in the dungeon. */
export const REMAINS_MOST = 9;

/** Health of a gold chest per level. */
export const DECOY_HEALTH = 30;

/** Kinds of heroes. */
export type HeroKind =
  "warrior" | "thief" | "cleric" | "knight" | "champion" | "paladin" | "golem" | "king" | "archer";

/** Heroes that lead a last wave. They cannot be captured or dropped by a trapdoor. */
export const BOSSES = ["golem", "king"] as const satisfies readonly HeroKind[];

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
  archer: { health: 5, damage: 1, speed: 1, gold: 2, goal: "treasure" },
  cleric: { health: 7, damage: 1, speed: 1, gold: 2, goal: "treasure" },
  knight: { health: 14, damage: 2, speed: 1, gold: 3, goal: "throne" },
  champion: { health: 45, damage: 4, speed: 1, gold: 10, goal: "throne" },
  paladin: { health: 12, damage: 2, speed: 1, gold: 3, goal: "throne" },
  golem: { health: 40, damage: 4, speed: 1, gold: 10, goal: "throne" },
  king: { health: 40, damage: 3, speed: 1, gold: 10, goal: "throne" },
};

/** Damage every hit on a golem loses; the master's own strikes do not. */
export const GOLEM_ARMOUR = 2;

/** Tiles within which the king's guards take his damage. */
export const GUARD_REACH = 1;

/** Arrows of an archer: damage per step to a minion, and how far they fly, also over rock. */
export const ARROWS = { damage: 2, reach: 2 } as const;

/** Health a cleric gives every other hero next to it per step. */
export const HEALING = 1;

/** Waves of an ordinary round. */
export const WAVES = 12;

/** Waves to beat per length of a round. */
export const WAVE_COUNTS: Readonly<Record<Length, number>> = {
  "8": 8,
  "12": WAVES,
  endless: Number.POSITIVE_INFINITY,
};

/**
 * Actions after which an endless round ends by itself. A stored round can have 20,000 at most, or
 * it would be lost.
 */
export const MOST_ACTS = 19_000;

/** Steps between two waves while the gate is open. */
export const WAVE_BREAK = 6;

/** Most steps that are skipped at once. */
export const SKIP_STEPS = 300;

/** Steps of a wave after which clerics are too tired to heal, so that no fight lasts forever. */
export const HEALING_STEPS = 200;

/** Factor for the health of the heroes per level of difficulty. */
export const LEVELS = { easy: 1.6, normal: 2.2, hard: 2.8 } as const;

/** Level of difficulty. */
export type Level = keyof typeof LEVELS;
