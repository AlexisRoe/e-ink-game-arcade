import type { FoeKind, Level } from "./defender.constants";

/** The world of a round. */
export interface DefenderPuzzle {
  /** Level of difficulty. */
  readonly level: Level;
  /** Goes on until the last ship is lost. */
  readonly isEndless: boolean;
  /** Start of the random numbers, so that a replay always runs the same way. */
  readonly seed: number;
  /** Height of the mountains per column. */
  readonly hills: readonly number[];
}

/** Something in the world. */
export interface Thing {
  /** Number that stays the same while it exists. */
  readonly id: number;
  /** Column. */
  readonly x: number;
  /** Row, counted from the top. */
  readonly y: number;
}

/** An enemy. */
export interface Foe extends Thing {
  /** What it is. */
  readonly kind: FoeKind;
  /** Number of the person it carries, or null. */
  readonly cargo: number | null;
}

/** A person. */
export interface Person extends Thing {
  /** Standing on the ground, carried by a lander, falling, or on board of the ship. */
  readonly status: "ground" | "carried" | "falling" | "aboard";
  /** Rows fallen so far. */
  readonly fallen: number;
}

/** A shot, or a mine when it does not move. */
export interface Shot extends Thing {
  /** Columns per step. */
  readonly dx: number;
  /** Rows per step. */
  readonly dy: number;
  /** Steps left. */
  readonly life: number;
}

/** The player's ship. */
export interface Ship {
  /** Column. */
  readonly x: number;
  /** Row. */
  readonly y: number;
  /** Columns per step. */
  readonly speed: number;
  /** Steps left in which nothing harms it. */
  readonly shield: number;
}

/** The most important thing that happened in a step. */
export type News =
  "wave" | "crash" | "planet" | "mutant" | "taken" | "caught" | "home" | "landed" | "died";

/** Position of a round. */
export interface DefenderState extends DefenderPuzzle {
  /** State of the random numbers. */
  readonly random: number;
  /** Number for the next thing. */
  readonly nextId: number;
  /** Steps played. */
  readonly step: number;
  /** Steps in which the player did something. */
  readonly commands: number;
  /** Waves beaten. */
  readonly wave: number;
  /** Steps of this wave. */
  readonly waveStep: number;
  /** Enemies of this wave that are still to come. */
  readonly reserve: readonly FoeKind[];
  /** The ship. */
  readonly ship: Ship;
  /** Ships left, with the one that is flying. */
  readonly ships: number;
  /** Smart bombs left. */
  readonly bombs: number;
  /** Points. */
  readonly points: number;
  /** Enemies. */
  readonly foes: readonly Foe[];
  /** People that are alive. */
  readonly people: readonly Person[];
  /** Shots and mines. */
  readonly shots: readonly Shot[];
  /** Laser of the last step: where it started and its length. */
  readonly beam: {
    readonly x: number;
    readonly y: number;
    readonly length: number;
  } | null;
  /** Places where something blew up in the last step. */
  readonly blasts: readonly Thing[];
  /** What happened in the last step. */
  readonly news: News | null;
}

/** Lists that change during a step. */
type Lists = "reserve" | "foes" | "people" | "shots" | "blasts";

/** A copy of the state that is changed while a step is worked out. */
export type Draft = {
  -readonly [Key in keyof DefenderState]: Key extends Lists
    ? DefenderState[Key][number][]
    : DefenderState[Key];
};
