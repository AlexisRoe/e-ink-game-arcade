import { neighbours, ORTHOGONAL, range } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";
import {
  apply,
  type Content,
  costOf,
  doorsOf,
  found,
  frontier,
  GIFTS,
  type Gift,
  type Hero,
  isDungeon,
  isMonster,
  type LairAction,
  type LairPuzzle,
  type LairState,
  lifeOf,
  MAP,
  obstacle,
  outcome,
  ROOMS,
  type Strengths,
  start,
} from "./lair.utils";

/** Life at the start compared with what the best way needs, per level of difficulty. */
export const LEVELS = { easy: 1.5, normal: 1.2, hard: 1 } as const;

/** Level of difficulty. */
export type Level = keyof typeof LEVELS;

/** What is in the rooms besides the entrance and the dragon. */
const CONTENT: readonly (readonly [Content, number])[] = [
  ["rat", 3],
  ["goblin", 3],
  ["orc", 3],
  ["ogre", 1],
  ["sword", 3],
  ["shield", 2],
  ["potion", 3],
  ["key", 2],
  ["shrine", 1],
  ["empty", 1],
];

/** Rooms that need a key; as many as there are keys. */
const LOCKED = 2;

/** Fewest passages beyond those that join all rooms, and how many more there can be. */
const EXTRA_PASSAGES = { min: 3, more: 3 } as const;

/** Names of the gifts. */
const GIFT_NAMES = Object.keys(GIFTS) as Gift[];

/**
 * Finds out how much life is needed. The cleared rooms and the chosen gift say everything
 * about a position except the life, so every such position is only worked out once.
 */
export function createSolver({ hero, rooms, locked, passages }: Omit<LairPuzzle, "life">) {
  const doors = doorsOf(passages);
  const known = new Map<number, number>();

  /** Life needed from here on to kill the dragon and survive. */
  const need = (cleared: number, strengths: Strengths, giftIndex: number): number => {
    const key = cleared * (GIFT_NAMES.length + 1) + giftIndex;
    const before = known.get(key);

    if (before !== undefined) return before;

    const isCleared = (room: number) => ((cleared >> room) & 1) === 1;
    const reachable = range(ROOMS).filter(
      (room) => !isCleared(room) && doors[room]?.some(isCleared),
    );
    // Without a lock, taking a find at once is never worse than taking it later.
    const free = reachable.find((room) => !isMonster(rooms[room]) && !locked.includes(room));
    let best = Infinity;

    for (const room of free === undefined ? reachable : [free]) {
      const content = rooms[room] as Content;
      const isLocked = locked.includes(room);

      if (isLocked && strengths.keys === 0) continue;

      const next = cleared | (1 << room);

      if (isMonster(content)) {
        const rest = content === "dragon" ? 1 : need(next, strengths, giftIndex);
        best = Math.min(best, costOf(content, strengths) + rest);
        continue;
      }

      for (const gift of content === "shrine" ? GIFT_NAMES : [undefined]) {
        const index = gift ? GIFT_NAMES.indexOf(gift) + 1 : giftIndex;
        const rest = need(next, found(strengths, content, isLocked, gift), index);
        best = Math.min(best, Math.max(1, rest - lifeOf(hero, content, gift)));
      }
    }

    known.set(key, best);

    return best;
  };

  return {
    /** Life needed in a position. */
    needOf: (state: LairState, gift?: Gift): number =>
      outcome(state) === "won"
        ? 1
        : need(
            state.cleared.reduce((mask, room) => mask | (1 << room), 0),
            state,
            gift ? GIFT_NAMES.indexOf(gift) + 1 : 0,
          ),
    /** Number of positions that were worked out. */
    size: () => known.size,
  };
}

/** Every action that is possible now. */
export const actionsOf = (state: LairState): LairAction[] =>
  frontier(state)
    .filter((room) => obstacle(state, room) === null)
    .flatMap((room) =>
      state.rooms[room] === "shrine" ? GIFT_NAMES.map((gift) => ({ room, gift })) : [{ room }],
    );

/** The best way through a dungeon. */
export function solution(puzzle: LairPuzzle): LairAction[] {
  const solver = createSolver(puzzle);
  const actions: LairAction[] = [];
  let state = start(puzzle);
  let gift: Gift | undefined;

  while (!outcome(state)) {
    const step = actionsOf(state)
      .map((action) => ({ action, next: apply(state, action) as LairState }))
      .find(({ action, next }) => next.life >= solver.needOf(next, action.gift ?? gift));

    if (!step) break;

    actions.push(step.action);
    gift = step.action.gift ?? gift;
    state = step.next;
  }

  return actions;
}

/** Plays without a plan: takes everything in reach, and always the cheapest fight. */
export function playCheapest(puzzle: LairPuzzle, gift: Gift): LairState {
  let state = start(puzzle);

  while (!outcome(state)) {
    const price = ({ room }: LairAction) => {
      const content = state.rooms[room] as Content;

      return isMonster(content) ? costOf(content, state) : -1;
    };
    const [next] = actionsOf(state)
      .filter((action) => action.gift === undefined || action.gift === gift)
      .toSorted((a, b) => price(a) - price(b));
    state = apply(state, next as LairAction) as LairState;
  }

  return state;
}

/** True for a stored dungeon that can be won. */
export const isPuzzle = (value: unknown): value is LairPuzzle =>
  isDungeon(value) && createSolver(value).needOf(start(value)) <= value.life;

/** Passages that join all rooms, and a few more. */
function randomPassages(randomInt: RandomInt): [number, number][] {
  const all = shuffle(
    range(ROOMS).flatMap((room) =>
      neighbours(MAP, room, ORTHOGONAL)
        .filter((next) => next > room)
        .map((next): [number, number] => [room, next]),
    ),
    randomInt,
  );
  const group = range(ROOMS);
  const passages: [number, number][] = [];
  const rest: [number, number][] = [];

  for (const [a, b] of all) {
    const [from, to] = [group[a], group[b]];

    if (from === to) {
      rest.push([a, b]);
      continue;
    }

    passages.push([a, b]);

    for (const room of range(ROOMS)) if (group[room] === from) group[room] = to as number;
  }

  return [...passages, ...rest.slice(0, EXTRA_PASSAGES.min + randomInt(EXTRA_PASSAGES.more))];
}

/** The room with the longest way from `from`. */
function farthest(passages: LairPuzzle["passages"], from: number): number {
  const doors = doorsOf(passages);
  const way = [from];

  for (const room of way) {
    for (const next of doors[room] ?? []) if (!way.includes(next)) way.push(next);
  }

  return way.at(-1) ?? from;
}

/** Digs dungeons until one can be won, but on the higher levels not without a plan. */
export function create(hero: Hero, level: Level, randomInt: RandomInt): LairPuzzle {
  while (true) {
    const passages = randomPassages(randomInt);
    const entrance = randomInt(MAP.rows) * MAP.cols;
    const dragon = farthest(passages, entrance);
    const contents = shuffle(
      CONTENT.flatMap(([content, count]) => new Array<Content>(count).fill(content)),
      randomInt,
    );
    const rooms = range(ROOMS).map((room): Content => {
      if (room === entrance) return "entrance";

      return room === dragon ? "dragon" : (contents.pop() as Content);
    });
    const locked = shuffle(
      range(ROOMS).filter((room) => ["sword", "shield", "potion"].includes(rooms[room] ?? "")),
      randomInt,
    ).slice(0, LOCKED);
    const dungeon = { hero, rooms, locked, passages };
    const need = createSolver(dungeon).needOf(start({ ...dungeon, life: 1 }));

    if (need === Infinity) continue;

    const puzzle = { ...dungeon, life: Math.ceil(need * LEVELS[level]) };

    if (
      level === "easy" ||
      GIFT_NAMES.every((gift) => outcome(playCheapest(puzzle, gift)) === "lost")
    ) {
      return puzzle;
    }
  }
}
