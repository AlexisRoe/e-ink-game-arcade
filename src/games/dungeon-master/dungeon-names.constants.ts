import type { Building, HeroKind } from "./dungeon.constants";
import type { Obstacle } from "./dungeon.utils";

/** Display names of the buildings. */
export const BUILDING_NAMES: Readonly<Record<Building, string>> = {
  spikes: "Spikes",
  tar: "Tar",
  crossbow: "Crossbow",
  decoy: "Gold chest",
  goblin: "Goblin",
  imp: "Imp",
  orc: "Orc",
  kitchen: "Kitchen",
  arena: "Arena",
  crypt: "Crypt",
  mine: "Mine",
};

/** What the buildings do, in one sentence. */
export const BUILDING_HINTS: Readonly<Record<Building, string>> = {
  spikes: "On the floor. Hurt every hero on them in every step.",
  tar: "On the floor. Holds every hero for a step per level.",
  crossbow: "In the rock. Shoots two tiles far.",
  decoy:
    "On the floor. Lures all heroes away from their way until they have emptied it. Then it is gone.",
  goblin: "On the floor. Blocks the way and fights beside itself.",
  imp: "On the floor. Weak, but throws fire two tiles far.",
  orc: "On the floor. Blocks the way for long and hits hard.",
  kitchen: "In the rock. Minions up to two tiles away are fully healed after a raid.",
  arena: "In the rock. Minions up to two tiles away do 1 more damage per level.",
  crypt: "In the rock. Fallen minions up to two tiles away return as strong as before.",
  mine: "In the rock. Brings 3 gold after every raid.",
};

/** Display names of the heroes. */
export const HERO_NAMES: Readonly<Record<HeroKind, string>> = {
  warrior: "Warrior",
  thief: "Thief",
  cleric: "Cleric",
  knight: "Knight",
  champion: "Champion",
};

/** Why a tap did nothing. */
export const OBSTACLE_TEXTS: Readonly<Record<Obstacle, string>> = {
  gold: "You do not have enough gold.",
  taken: "Something is already there.",
  special: "Entrance, treasure and throne stay as they are.",
  granite: "Granite is too hard to work on.",
  unreachable: "Only rock next to the floor can be reached.",
  "needs-rock": "This belongs in the rock.",
  "needs-floor": "This belongs on the floor.",
  "closes-way": "The heroes must keep a way to the treasure and to you.",
  highest: "This cannot be improved any more.",
};
