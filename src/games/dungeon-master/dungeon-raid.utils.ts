import { withItem } from "@/utils/grid.utils";
import {
  BOLTS,
  DECOY_HEALTH,
  FIGHTERS,
  GOLD,
  HEALING,
  HEROES,
  type HeroKind,
  LEVELS,
  type Level,
  MASTER_DAMAGE,
  MINION_HEALTH,
  MINIONS,
  type Minion,
  REST,
  ROOM_EFFECT,
  TAR_STEPS,
} from "./dungeon.constants";
import type { Built, DungeonState, Hero } from "./dungeon.types";
import {
  type DecoyWays,
  decoyWays,
  distancesTo,
  hasRoom,
  nearestDecoy,
  nextTile,
  reachBetween,
} from "./dungeon-map.utils";

/** True for something that blocks the way and fights. */
export const isMinion = (kind: string): kind is Minion =>
  (MINIONS as readonly string[]).includes(kind);

/** Health of a new hero. */
export const healthOf = (kind: HeroKind, level: Level): number =>
  Math.round(HEROES[kind].health * LEVELS[level]);

/** Full health of something built; only minions and gold chests have any. */
export function fullHealth({ kind, level }: Pick<Built, "kind" | "level">): number {
  if (kind === "decoy") return DECOY_HEALTH * level;

  return isMinion(kind) ? MINION_HEALTH[kind] * level : 0;
}

/** Damage of something built on `cell` per step, with the help of an arena; 0 when it does not fight. */
export function damageOf(state: Pick<DungeonState, "built">, cell: number): number {
  const item = state.built[cell];

  if (!item || !(item.kind in FIGHTERS)) return 0;

  const { damage } = FIGHTERS[item.kind as keyof typeof FIGHTERS];
  const training = isMinion(item.kind) && hasRoom(state, cell, "arena") ? ROOM_EFFECT.arena : 0;

  return (damage + training) * item.level;
}

/** Takes health from heroes, pays for the defeated ones and returns their chests. */
function hurt(state: DungeonState, targets: readonly Hero[], damage: number): DungeonState {
  const ids = new Set(targets.map(({ id }) => id));
  const hit = state.heroes.map((hero) =>
    ids.has(hero.id) ? { ...hero, health: hero.health - damage } : hero,
  );
  const fallen = hit.filter(({ health }) => health <= 0);

  return {
    ...state,
    heroes: hit.filter(({ health }) => health > 0),
    gold: state.gold + fallen.reduce((sum, { kind }) => sum + HEROES[kind].gold, 0),
    chests: state.chests + fallen.filter(({ hasChest }) => hasChest).length,
  };
}

/** Strikes every hero on a tile with a bolt; null without a bolt or a hero there. */
export function strike(state: DungeonState, cell: number): DungeonState | null {
  const targets = state.heroes.filter(({ at }) => at === cell);

  if (state.bolts === 0 || targets.length === 0) return null;

  return settle({ ...hurt(state, targets, BOLTS.damage), bolts: state.bolts - 1 });
}

/** Changes one hero. */
const withHero = (state: DungeonState, hero: Hero): DungeonState => ({
  ...state,
  heroes: state.heroes.map((other) => (other.id === hero.id ? hero : other)),
});

/** Ways to the places heroes walk to. They do not change during a step. */
interface Ways {
  /** Steps to the chests. */
  readonly treasure: readonly number[];
  /** Steps to the master. */
  readonly throne: readonly number[];
  /** Steps to the exit. */
  readonly entrance: readonly number[];
  /** Steps to every gold chest. */
  readonly decoys: DecoyWays;
}

/** Steps to where a hero wants to go now. */
function wayOf({ chests, built }: DungeonState, { hasChest, kind, at }: Hero, ways: Ways) {
  if (hasChest) return ways.entrance;

  const decoy = nearestDecoy(ways.decoys, built, at);

  if (decoy !== null) return ways.decoys.get(decoy) ?? [];

  // Without a chest left, the treasure hunters turn against the master.
  return HEROES[kind].goal === "treasure" && chests > 0 ? ways.treasure : ways.throne;
}

/** One tile of a hero's way: it walks, hits what is in its way, takes a chest or leaves. */
function advance(state: DungeonState, hero: Hero, ways: Ways): DungeonState {
  const way = wayOf(state, hero, ways);
  const next = nextTile(way, hero.at);

  if (next === null) return state;

  const { damage } = HEROES[hero.kind];

  if (next === state.throne) return { ...state, life: Math.max(0, state.life - damage) };

  const guard = state.built[next];

  if (guard && guard.health > 0) {
    const health = Math.max(0, guard.health - damage);

    // An emptied gold chest is gone for good, and the next hero already walks on.
    const left = guard.kind === "decoy" && health === 0 ? null : { ...guard, health };

    return { ...state, built: withItem(state.built, next, left) };
  }

  if (hero.hasChest && next === state.entrance) {
    return { ...state, heroes: state.heroes.filter(({ id }) => id !== hero.id) };
  }

  const takes = way === ways.treasure && next === state.treasure;
  const stuck = guard?.kind === "tar" ? guard.level * TAR_STEPS : 0;

  return {
    ...withHero(state, { ...hero, at: next, stuck, hasChest: hero.hasChest || takes }),
    chests: state.chests - Number(takes),
  };
}

/** Moves every hero by its speed. A fight, tar and the end of the way stop it. */
function moveHeroes(state: DungeonState): DungeonState {
  const ways: Ways = {
    treasure: distancesTo(state, state.treasure),
    throne: distancesTo(state, state.throne),
    entrance: distancesTo(state, state.entrance),
    decoys: decoyWays(state),
  };
  let now = state;

  for (const { id, kind } of state.heroes) {
    for (let tile = 0; tile < HEROES[kind].speed; tile++) {
      const hero = now.heroes.find((other) => other.id === id);

      if (!hero) break;

      if (hero.stuck > 0) {
        now = withHero(now, { ...hero, stuck: hero.stuck - 1 });
        break;
      }

      now = advance(now, hero, ways);

      if (now.heroes.find((other) => other.id === id)?.at === hero.at) break;
    }
  }

  return now;
}

/** Lets traps, minions and the master strike. They aim at the hero closest to the throne. */
function defend(state: DungeonState): DungeonState {
  const distances = distancesTo(state, state.throne);
  const urgency = ({ at, hasChest }: Hero) => (hasChest ? -1 : (distances[at] ?? 0));
  let now = state;

  /** Strikes the most urgent hero in reach. */
  const hitFirst = (cell: number, reach: number, damage: number) => {
    const [target] = now.heroes
      .filter(({ at }) => reachBetween(at, cell) <= reach)
      .sort((a, b) => urgency(a) - urgency(b));

    if (target) now = hurt(now, [target], damage);
  };

  for (const [cell, item] of state.built.entries()) {
    if (!item || !(item.kind in FIGHTERS) || (isMinion(item.kind) && item.health === 0)) continue;

    const damage = damageOf(state, cell);

    if (item.kind === "spikes") {
      const targets = now.heroes.filter(({ at }) => at === cell);
      now = hurt(now, targets, damage);
    } else {
      hitFirst(cell, FIGHTERS[item.kind as keyof typeof FIGHTERS].reach, damage);
    }
  }

  hitFirst(state.throne, 1, MASTER_DAMAGE);

  return now;
}

/** Lets clerics heal the other heroes next to them. */
function heal(state: DungeonState): DungeonState {
  const clerics = state.heroes.filter(({ kind }) => kind === "cleric");

  if (clerics.length === 0) return state;

  return {
    ...state,
    heroes: state.heroes.map((hero) => {
      const isHelped = clerics.some(
        ({ id, at }) => id !== hero.id && reachBetween(at, hero.at) <= 1,
      );
      const health = Math.min(healthOf(hero.kind, state.level), hero.health + HEALING);

      return isHelped ? { ...hero, health } : hero;
    }),
  };
}

/**
 * The minions after a raid: the wounded rest, and the fallen come back one level lower, or not at
 * all from the first level. Next to a crypt they keep their level.
 */
function recover(state: DungeonState): (Built | null)[] {
  return state.built.map((item, cell) => {
    if (!item || !isMinion(item.kind)) return item;

    if (item.health === 0 && !hasRoom(state, cell, "crypt")) {
      const weaker = { ...item, level: item.level - 1 };

      return weaker.level === 0 ? null : { ...weaker, health: fullHealth(weaker) };
    }

    const full = fullHealth(item);
    const rested = hasRoom(state, cell, "kitchen")
      ? full
      : Math.min(full, item.health + REST * item.level);

    return { ...item, health: rested };
  });
}

/** Ends the raid when the last hero is gone, and when the master or the treasure is lost. */
function settle(state: DungeonState): DungeonState {
  const isLost = state.life === 0 || isRobbed(state);

  if (isLost) return { ...state, isRaided: false };

  if (state.heroes.length > 0 || state.queue.length > 0) return state;

  const mines = state.built.filter((item) => item?.kind === "mine").length;

  return {
    ...state,
    isRaided: false,
    raid: state.raid + 1,
    built: recover(state),
    gold: state.gold + GOLD.raid + mines * ROOM_EFFECT.mine,
  };
}

/** True when no chest is left, not even one that is still being carried out. */
export const isRobbed = ({ chests, heroes }: DungeonState): boolean =>
  chests === 0 && !heroes.some(({ hasChest }) => hasChest);

/** One step of a raid: heroes act, the next one comes in, and the dungeon strikes back. */
export function playStep(state: DungeonState): DungeonState {
  const moved = moveHeroes(state);
  const [next, ...queue] = moved.queue;
  const step = state.step + 1;
  const heroes = next
    ? [
        ...moved.heroes,
        {
          id: step,
          kind: next,
          health: healthOf(next, state.level),
          at: state.entrance,
          stuck: 0,
          hasChest: false,
        },
      ]
    : moved.heroes;

  return settle(heal(defend({ ...moved, step, queue, heroes })));
}
