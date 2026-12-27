import type { Outcome } from "@/arcade/game.types";
import { isIndexList, isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { neighbours, ORTHOGONAL, range } from "@/utils/grid.utils";

/** Rooms per row and column of the dungeon. */
export const MAP = { cols: 6, rows: 4 } as const;

/** Number of rooms. */
export const ROOMS = MAP.cols * MAP.rows;

/** Health and strength of the monsters. */
export const MONSTERS = {
  rat: { health: 4, strength: 2 },
  goblin: { health: 6, strength: 3 },
  orc: { health: 10, strength: 5 },
  ogre: { health: 16, strength: 7 },
  dragon: { health: 30, strength: 9 },
} as const;

/** Name of a monster. */
export type Monster = keyof typeof MONSTERS;

/** Things to find. */
export const FINDS = ["sword", "shield", "potion", "key", "shrine"] as const;

/** Name of a find. */
export type Find = (typeof FINDS)[number];

/** What is in a room. */
export type Content = Monster | Find | "entrance" | "empty";

/** Everything that can be in a room. */
const CONTENTS: readonly Content[] = [
  ...(Object.keys(MONSTERS) as Monster[]),
  ...FINDS,
  "entrance",
  "empty",
];

/** Gifts of the shrine; one of them can be chosen. */
export const GIFTS = { attack: 1, armour: 1, life: 8 } as const;

/** Name of a gift. */
export type Gift = keyof typeof GIFTS;

/** What the heroes start with, and how much life a potion gives them. */
export const HEROES = {
  warrior: { attack: 3, armour: 0, potion: 6 },
  knight: { attack: 2, armour: 1, potion: 6 },
  healer: { attack: 2, armour: 0, potion: 12 },
} as const;

/** Name of a hero. */
export type Hero = keyof typeof HEROES;

/** A dungeon. */
export interface LairPuzzle {
  /** Who goes in. */
  readonly hero: Hero;
  /** Life at the start. */
  readonly life: number;
  /** What is in the rooms, row by row. */
  readonly rooms: readonly Content[];
  /** Rooms that need a key. */
  readonly locked: readonly number[];
  /** Pairs of joined rooms. */
  readonly passages: readonly (readonly [number, number])[];
}

/** Enters a room; the shrine needs the chosen gift. */
export interface LairAction {
  /** The room. */
  readonly room: number;
  /** Gift of the shrine. */
  readonly gift?: Gift;
}

/** Values of the hero that count in a fight or at a door. */
export interface Strengths {
  /** Damage per blow. */
  readonly attack: number;
  /** Damage kept off per blow. */
  readonly armour: number;
  /** Keys not used yet. */
  readonly keys: number;
}

/** Position of a round. */
export interface LairState extends LairPuzzle, Strengths {
  /** Rooms that were entered, in order. */
  readonly cleared: readonly number[];
}

/** True when a monster is in the room. */
export const isMonster = (content: Content | undefined): content is Monster =>
  content !== undefined && content in MONSTERS;

/** Life a fight costs. The hero strikes first, so the last blow is not answered. */
export function costOf(monster: Monster, { attack, armour }: Strengths): number {
  const { health, strength } = MONSTERS[monster];
  const blows = Math.ceil(health / attack);

  return (blows - 1) * Math.max(0, strength - armour);
}

/** Rooms joined to each room. */
export function doorsOf(passages: LairPuzzle["passages"]): number[][] {
  const doors: number[][] = range(ROOMS).map(() => []);

  for (const [a, b] of passages) {
    doors[a]?.push(b);
    doors[b]?.push(a);
  }

  return doors;
}

/** Values of the hero after a find. */
export function found(
  { attack, armour, keys }: Strengths,
  content: Content,
  isLocked: boolean,
  gift?: Gift,
): Strengths {
  return {
    attack: attack + Number(content === "sword") + (gift === "attack" ? GIFTS.attack : 0),
    armour: armour + Number(content === "shield") + (gift === "armour" ? GIFTS.armour : 0),
    keys: keys + Number(content === "key") - Number(isLocked),
  };
}

/** Life a find gives. */
export function lifeOf(hero: Hero, content: Content, gift?: Gift): number {
  if (content === "potion") return HEROES[hero].potion;

  return gift === "life" ? GIFTS.life : 0;
}

/** The hero at the entrance. */
export function start({ hero, life, rooms, locked, passages }: LairPuzzle): LairState {
  const { attack, armour } = HEROES[hero];

  return {
    hero,
    life,
    rooms,
    locked,
    passages,
    attack,
    armour,
    keys: 0,
    cleared: [rooms.indexOf("entrance")],
  };
}

/** Rooms next to those that are cleared, whether or not the hero is able to enter them. */
export function frontier({ passages, cleared }: LairState): number[] {
  const next = passages.flatMap(([a, b]) => {
    const isA = cleared.includes(a);

    return isA === cleared.includes(b) ? [] : [isA ? b : a];
  });

  return [...new Set(next)];
}

/** Why a room next to a cleared one cannot be entered, or null when it can. */
export function obstacle(state: LairState, room: number): "key" | "life" | null {
  const content = state.rooms[room];

  if (state.locked.includes(room) && state.keys === 0) return "key";

  return isMonster(content) && costOf(content, state) >= state.life ? "life" : null;
}

/** Won when the dragon is dead, lost when no room can be entered. */
export function outcome(state: LairState): Outcome | null {
  if (state.cleared.includes(state.rooms.indexOf("dragon"))) return "won";

  return frontier(state).some((room) => obstacle(state, room) === null) ? null : "lost";
}

/** Enters a room, fights the monster or takes what is there. */
export function apply(state: LairState, { room, gift }: LairAction): LairState | null {
  const content = state.rooms[room];

  if (
    content === undefined ||
    outcome(state) ||
    !frontier(state).includes(room) ||
    obstacle(state, room) ||
    (content === "shrine") !== (gift !== undefined)
  ) {
    return null;
  }

  const change = isMonster(content) ? -costOf(content, state) : lifeOf(state.hero, content, gift);

  return {
    ...state,
    ...found(state, content, state.locked.includes(room), gift),
    life: state.life + change,
    cleared: [...state.cleared, room],
  };
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is LairAction {
  return (
    isObject(value) &&
    isInt(value.room, 0, ROOMS - 1) &&
    (value.gift === undefined || isOneOf(value.gift, Object.keys(GIFTS)))
  );
}

/** True for a passage between two rooms side by side. */
function isPassage(value: unknown): value is [number, number] {
  return (
    isIndexList(value, ROOMS) &&
    value.length === 2 &&
    neighbours(MAP, value[0] as number, ORTHOGONAL).includes(value[1] as number)
  );
}

/** True for a stored dungeon; whether it can be won is checked by the caller. */
export function isDungeon(value: unknown): value is LairPuzzle {
  return (
    isObject(value) &&
    isOneOf(value.hero, Object.keys(HEROES)) &&
    isInt(value.life, 1, Number.MAX_SAFE_INTEGER) &&
    Array.isArray(value.rooms) &&
    value.rooms.length === ROOMS &&
    value.rooms.every((content) => isOneOf(content, CONTENTS)) &&
    ["entrance", "dragon"].every(
      (one) => (value.rooms as unknown[]).filter((content) => content === one).length === 1,
    ) &&
    isIndexList(value.locked, ROOMS) &&
    Array.isArray(value.passages) &&
    value.passages.every(isPassage)
  );
}
