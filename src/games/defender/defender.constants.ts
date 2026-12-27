/** Size of the world. It is a ring: beyond the last column comes the first one. */
export const WORLD = { cols: 48, rows: 9 } as const;

/** Row of the ground, on which the people stand. */
export const GROUND = WORLD.rows - 1;

/** Columns in view behind and in front of the ship, which always flies to the right. */
export const VIEW = { behind: 3, ahead: 11 } as const;

/** Columns the laser reaches; it ends at the edge of the view. */
export const LASER_REACH = VIEW.ahead;

/** Slowest and fastest flight in columns per step. The ship never stands still. */
export const SPEED = { min: 1, max: 2 } as const;

/** Ships at the start. */
export const SHIPS = 3;

/** Smart bombs at the start. */
export const BOMBS = 3;

/** People on the ground at the start. */
export const PEOPLE = 8;

/** Waves of a round that is not endless. In an endless round the planet is settled again after as many. */
export const WAVES = 5;

/** Steps after which even an endless round is over; more could not be stored. */
export const MAX_STEPS = 19_000;

/** Steps without harm after a ship was lost. */
export const SHIELD_STEPS = 5;

/** One in so many jumps through hyperspace destroys the ship. */
export const JUMP_RISK = 6;

/** Deepest fall in rows that a person survives. */
export const SAFE_FALL = 3;

/** Points for an extra ship and bomb. */
export const EXTRA_SHIP_POINTS = 10_000;

/** Points for people. */
export const PEOPLE_POINTS = { caught: 500, broughtHome: 500, landed: 250, perWave: 100 } as const;

/** Steps between two groups of a wave, and the size of a group. */
export const GROUP = { steps: 16, size: 3 } as const;

/** Baiters come when a wave takes too long: first after `from` steps, then every `every` steps. */
export const BAITERS = { from: 150, every: 40, most: 2 } as const;

/** Steps a shot flies, steps a mine lies, and the most mines at a time. */
export const SHOTS = { flight: 8, mine: 30, mostMines: 8 } as const;

/** Swarmers in a pod. */
export const SWARM = 3;

/** Kinds of enemies. */
export type FoeKind = "lander" | "mutant" | "bomber" | "pod" | "swarmer" | "baiter";

/** Points per enemy, as in the arcade game of 1981. */
export const FOE_POINTS: Readonly<Record<FoeKind, number>> = {
  lander: 150,
  mutant: 150,
  bomber: 250,
  pod: 1000,
  swarmer: 150,
  baiter: 200,
};

/** Enemies of the first waves; later ones are like the last, with more landers. */
export const FLEETS: readonly (readonly (readonly [FoeKind, number])[])[] = [
  [["lander", 5]],
  [
    ["lander", 6],
    ["bomber", 1],
  ],
  [
    ["lander", 6],
    ["bomber", 2],
    ["pod", 1],
  ],
  [
    ["lander", 7],
    ["bomber", 2],
    ["pod", 2],
  ],
  [
    ["lander", 8],
    ["bomber", 3],
    ["pod", 2],
  ],
];

/**
 * Levels of difficulty: an enemy in view fires in one of `fire` steps, hunters pause in one of
 * `pause` steps, and landers move in one of `lander` steps.
 */
export const LEVELS = {
  easy: { fire: 24, pause: 2, lander: 4 },
  normal: { fire: 14, pause: 3, lander: 3 },
  hard: { fire: 8, pause: 6, lander: 2 },
} as const;

/** Level of difficulty. */
export type Level = keyof typeof LEVELS;

/** What the player can do in a step. */
export const COMMANDS = ["wait", "up", "down", "slower", "faster", "fire", "bomb", "jump"] as const;

/** One of {@link COMMANDS}. */
export type Command = (typeof COMMANDS)[number];

/** Time between two steps in milliseconds per pace; in turns the time stands still. */
export const PACES = { turns: null, slow: 600, fast: 300 } as const;

/** Pace of the game. */
export type Pace = keyof typeof PACES;
