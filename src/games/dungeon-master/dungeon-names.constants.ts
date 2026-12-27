import type { Building, FindKind, HeroKind } from "./dungeon.constants";
import type { Obstacle } from "./dungeon.utils";

/** Display names of the buildings. */
export const BUILDING_NAMES: Readonly<Record<Building, string>> = {
  spikes: "Spikes",
  tar: "Tar",
  crossbow: "Crossbow",
  decoy: "Gold chest",
  ballista: "Ballista",
  vent: "Flame vent",
  trapdoor: "Trapdoor",
  door: "Door",
  goblin: "Goblin",
  imp: "Imp",
  orc: "Orc",
  wizard: "Wizard",
  necromancer: "Necro",
  bomber: "Bomber",
  kitchen: "Kitchen",
  arena: "Arena",
  crypt: "Crypt",
  mine: "Mine",
  workshop: "Workshop",
  prison: "Prison",
  altar: "Altar",
};

/** What the buildings do, in one sentence. */
export const BUILDING_HINTS: Readonly<Record<Building, string>> = {
  spikes: "On the floor. Hurt every hero on them in every step.",
  tar: "On the floor. Holds every hero for a step per level.",
  crossbow: "In the rock. Shoots two tiles far.",
  decoy:
    "On the floor. Lures all heroes away from their way until they have emptied it. Then it is gone.",
  ballista: "In the rock. Hits every hero in a straight line, as far as no rock is in the way.",
  vent: "In the rock. Sets all heroes next to it on fire, then has to rest.",
  trapdoor: "On the floor. Sends a hero back to the entrance, then has to rest.",
  door: "On the floor. Heroes have to break it down, while your dungeon strikes them.",
  goblin: "On the floor. Blocks the way and fights beside itself.",
  imp: "On the floor. Weak, but throws fire two tiles far.",
  orc: "On the floor. Blocks the way for long and hits hard.",
  wizard: "On the floor. Dark magic two tiles far: freezes, burns or throws plasma at random.",
  necromancer:
    "On the floor. Frail, but raises defeated heroes as skeletons, 3 at a time and more per level.",
  bomber:
    "On the floor. Does not fight, but explodes when it falls and hurts all heroes beside it.",
  kitchen: "In the rock. Heals all minions up to two tiles away, then has to rest.",
  arena: "In the rock. Minions up to two tiles away do 1 more damage per level.",
  crypt: "In the rock. Revives a fallen minion up to two tiles away, then has to rest.",
  mine: "In the rock. Brings 3 to 9 gold after every wave.",
  workshop: "In the rock. Traps that hurt, up to two tiles away, do 1 more damage.",
  prison:
    "In the rock. Holds two heroes that fall up to two tiles away. Between waves they bring gold or life.",
  altar: "In the rock. Takes a minion up to two tiles away for lightning, then has to rest.",
};

/** Display names of the heroes. */
export const HERO_NAMES: Readonly<Record<HeroKind, string>> = {
  warrior: "Warrior",
  thief: "Thief",
  archer: "Archer",
  cleric: "Cleric",
  knight: "Knight",
  champion: "Champion",
  paladin: "Paladin",
  golem: "Golem",
  king: "King",
};

/** Display names of the finds. */
export const FIND_NAMES: Readonly<Record<FindKind, string>> = {
  trap: "Old trap",
  scroll: "Scroll",
  voucher: "Voucher",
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
  occupied: "Somebody is standing there.",
  fallen: "A fallen minion cannot be improved.",
  highest: "This cannot be improved any more.",
  forbidden: "This scenario does without it.",
  limit: "This scenario allows no more buildings. Improve or remove one.",
};
