import { withItem } from "@/utils/grid.utils";
import {
  ARENA_DAMAGE,
  BOLTS,
  FIGHTERS,
  GOLD,
  HEALING,
  HEALING_STEPS,
  HEROES,
  LEVELS,
  type Level,
  MASTER_DAMAGE,
  REMAINS_MOST,
  SPELL,
  SPELLS,
  TAR_STEPS,
  WAVE_BREAK,
} from "./dungeon.constants";
import type { DungeonState, Group, Hero } from "./dungeon.types";
import {
  type DecoyWays,
  decoyWays,
  distancesTo,
  hasRoom,
  nearestDecoy,
  nextTile,
  reachBetween,
} from "./dungeon-map.utils";
import { isMinion, minedGold, recover, runRooms } from "./dungeon-rooms.utils";
import { moveSkeletons, raiseSkeletons } from "./dungeon-undead.utils";
import { drawAt } from "./dungeon-waves.utils";

/** Health of a new hero. */
export const healthOf = ({ kind, strength }: Omit<Group, "count">, level: Level): number =>
  Math.round(HEROES[kind].health * strength * LEVELS[level]);

/** Gold for defeating a hero; a strong one is worth more. */
const goldOf = ({ kind, strength }: Omit<Group, "count">): number =>
  Math.max(1, Math.round(HEROES[kind].gold * strength));

/** Damage of something built on `cell` per step, with the help of an arena; 0 when it does not fight. */
export function damageOf(state: Pick<DungeonState, "built">, cell: number): number {
  const item = state.built[cell];

  if (!item || !(item.kind in FIGHTERS)) return 0;

  const { damage } = FIGHTERS[item.kind as keyof typeof FIGHTERS];
  const training = isMinion(item.kind) && hasRoom(state, cell, "arena") ? ARENA_DAMAGE : 0;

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
    gold: state.gold + fallen.reduce((sum, { gold }) => sum + gold, 0),
    remains: Math.min(REMAINS_MOST, state.remains + fallen.length),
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

  const foe = state.skeletons.find(({ at }) => at === next);

  if (foe) {
    const health = foe.health - damage;

    return {
      ...state,
      skeletons: state.skeletons.flatMap((other) => {
        if (other.id !== foe.id) return [other];

        return health > 0 ? [{ ...foe, health }] : [];
      }),
    };
  }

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

/** Moves every hero by its speed. A fight, tar, ice and the end of the way stop it. */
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
        now = withHero(now, {
          ...hero,
          stuck: hero.stuck - 1,
          isFrozen: hero.isFrozen && hero.stuck > 1,
        });
        break;
      }

      now = advance(now, hero, ways);

      if (now.heroes.find((other) => other.id === id)?.at === hero.at) break;
    }
  }

  return now;
}

/** Lets a dark wizard throw a random spell at a hero. */
function castSpell(state: DungeonState, cell: number, target: Hero, damage: number): DungeonState {
  const spell = SPELLS[drawAt(SPELLS.length, state.seed, state.clock, cell)];

  if (spell === "plasma") {
    const targets = state.heroes.filter(({ at }) => at === target.at);

    return hurt(state, targets, damage * SPELL.plasma);
  }

  if (spell === "freeze" && target.thawedAt <= state.clock) {
    const frozen = {
      ...target,
      stuck: target.stuck + SPELL.frozen,
      isFrozen: true,
      thawedAt: state.clock + SPELL.frozen + SPELL.thawed,
    };

    return hurt(withHero(state, frozen), [target], damage);
  }

  // Also instead of ice, as long as the hero is safe from it.
  return withHero(state, {
    ...target,
    burning: SPELL.burning,
    burnDamage: Math.max(damage, target.burning > 0 ? target.burnDamage : 0),
  });
}

/** Lets the flames hurt every burning hero. */
function burn(state: DungeonState): DungeonState {
  let now = state;

  for (const hero of state.heroes) {
    if (hero.burning === 0) continue;

    now = hurt(withHero(now, { ...hero, burning: hero.burning - 1 }), [hero], hero.burnDamage);
  }

  return now;
}

/** Lets traps, minions and the master strike. They aim at the hero closest to the throne. */
function defend(state: DungeonState): DungeonState {
  const distances = distancesTo(state, state.throne);
  const urgency = ({ at, hasChest }: Hero) => (hasChest ? -1 : (distances[at] ?? 0));
  let now = state;

  /** The most urgent hero in reach. */
  const firstIn = (cell: number, reach: number): Hero | undefined =>
    now.heroes
      .filter(({ at }) => reachBetween(at, cell) <= reach)
      .sort((a, b) => urgency(a) - urgency(b))[0];

  for (const [cell, item] of state.built.entries()) {
    if (!item || !(item.kind in FIGHTERS) || (isMinion(item.kind) && item.health === 0)) continue;

    const damage = damageOf(state, cell);

    if (item.kind === "spikes") {
      const targets = now.heroes.filter(({ at }) => at === cell);
      now = hurt(now, targets, damage);
      continue;
    }

    const target = firstIn(cell, FIGHTERS[item.kind as keyof typeof FIGHTERS].reach);

    if (!target) continue;

    now =
      item.kind === "wizard" ? castSpell(now, cell, target, damage) : hurt(now, [target], damage);
  }

  const target = firstIn(state.throne, 1);

  return target ? hurt(now, [target], MASTER_DAMAGE) : now;
}

/** Lets clerics heal the other heroes next to them, until they are tired. */
function heal(state: DungeonState): DungeonState {
  const clerics = state.heroes.filter(({ kind }) => kind === "cleric");

  if (clerics.length === 0 || state.step > HEALING_STEPS) return state;

  return {
    ...state,
    heroes: state.heroes.map((hero) => {
      const isHelped = clerics.some(
        ({ id, at }) => id !== hero.id && reachBetween(at, hero.at) <= 1,
      );
      const health = Math.min(hero.fullHealth, hero.health + HEALING);

      return isHelped ? { ...hero, health } : hero;
    }),
  };
}

/** Ends the wave when its last hero is gone. Skeletons crumble with it. */
function settle(state: DungeonState): DungeonState {
  if (isLost(state) || state.heroes.length > 0 || state.queue.length > 0) return state;

  return {
    ...state,
    isWave: false,
    pause: WAVE_BREAK,
    beaten: state.beaten + 1,
    skeletons: [],
    built: recover(state),
    gold: state.gold + GOLD.wave + minedGold(state),
  };
}

/** True when the master has fallen or no chest is left, not even one that is being carried out. */
export const isLost = ({ life, chests, heroes }: DungeonState): boolean =>
  life === 0 || (chests === 0 && !heroes.some(({ hasChest }) => hasChest));

/** True while time passes: with the gate open, and with heroes inside. */
export const isRunning = ({ isGateOpen, heroes }: DungeonState): boolean =>
  isGateOpen || heroes.length > 0;

/** Lets the next wave begin. */
const beginWave = (state: DungeonState): DungeonState => ({
  ...state,
  isWave: true,
  step: 0,
  bolts: BOLTS.perWave,
  queue: (state.waves[state.beaten] ?? []).flatMap(({ kind, count, strength }) =>
    new Array<Omit<Group, "count">>(count).fill({ kind, strength }),
  ),
});

/** Lets the next hero in through the open gate. */
function enter(state: DungeonState): DungeonState {
  const [next, ...queue] = state.queue;

  if (!next || !state.isGateOpen) return state;

  const health = healthOf(next, state.level);
  const hero: Hero = {
    id: state.clock,
    kind: next.kind,
    health,
    fullHealth: health,
    gold: goldOf(next),
    at: state.entrance,
    stuck: 0,
    isFrozen: false,
    thawedAt: 0,
    burning: 0,
    burnDamage: 0,
    hasChest: false,
  };

  return { ...state, queue, heroes: [...state.heroes, hero] };
}

/** Lets a skeleton strike a hero. */
const strikeHero = (state: DungeonState, heroId: number, damage: number): DungeonState =>
  hurt(
    state,
    state.heroes.filter(({ id }) => id === heroId),
    damage,
  );

/**
 * One step: heroes act, the next one comes in, and the dungeon strikes back. Between two waves only
 * the rooms work.
 */
export function playStep(state: DungeonState): DungeonState {
  const clock = state.clock + 1;

  if (!state.isWave && state.pause > 0) {
    return runRooms({ ...state, clock, pause: state.pause - 1 });
  }

  const wave = state.isWave ? state : beginWave(state);
  const entered = enter(moveHeroes({ ...wave, clock, step: wave.step + 1 }));
  const fought = defend(moveSkeletons(raiseSkeletons(burn(entered)), strikeHero));

  return settle(runRooms(heal(fought)));
}
