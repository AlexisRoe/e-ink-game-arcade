import {
  ARENA_DAMAGE,
  BALLISTA,
  type Building,
  FIGHTERS,
  REMAINS_MOST,
  VENT,
} from "./dungeon.constants";
import type { DungeonState, Hero } from "./dungeon.types";
import { type Attacker, damagePerHero } from "./dungeon-bosses.utils";
import { distancesTo, hasRoom } from "./dungeon-map.utils";
import { isMinion } from "./dungeon-rooms.utils";
import { capture, workshopBonus } from "./dungeon-support.utils";

/** Damage per level of everything that hurts by itself. */
const DAMAGES: Readonly<Partial<Record<Building, number>>> = {
  ...Object.fromEntries(Object.entries(FIGHTERS).map(([kind, { damage }]) => [kind, damage])),
  ballista: BALLISTA.damage,
  vent: VENT.damage,
};

/**
 * Damage of something built on `cell` per strike, with the help of an arena or a workshop; 0 when
 * it does not fight.
 */
export function damageOf(state: Pick<DungeonState, "built">, cell: number): number {
  const item = state.built[cell];
  const damage = item && DAMAGES[item.kind];

  if (!item || !damage) return 0;

  const arena = () => (hasRoom(state, cell, "arena") ? ARENA_DAMAGE : 0);
  const training = isMinion(item.kind) ? arena() : workshopBonus(state, cell);

  return (damage + training) * item.level;
}

/** Changes one hero. */
export const withHero = (state: DungeonState, hero: Hero): DungeonState => ({
  ...state,
  heroes: state.heroes.map((other) => (other.id === hero.id ? hero : other)),
});

/** A hero set on fire for some steps. A fire that already burns hotter keeps its damage. */
export const ignited = (hero: Hero, damage: number, steps: number): Hero => ({
  ...hero,
  burning: Math.max(steps, hero.burning),
  burnDamage: Math.max(damage, hero.burning > 0 ? hero.burnDamage : 0),
});

/**
 * Order in which heroes are aimed at: first those who carry a chest, then the closest to the
 * throne.
 */
export function byUrgency(state: DungeonState): (a: Hero, b: Hero) => number {
  const distances = distancesTo(state, state.throne);
  const urgency = ({ at, hasChest }: Hero) => (hasChest ? -1 : (distances[at] ?? 0));

  return (a, b) => urgency(a) - urgency(b);
}

/**
 * Takes health from heroes, pays for the defeated ones, returns their chests and lets prisons take
 * them. Everything that hurts heroes goes through here.
 */
export function hurt(
  state: DungeonState,
  targets: readonly Hero[],
  damage: number,
  attacker: Attacker = "dungeon",
): DungeonState {
  const taken = damagePerHero(state, targets, damage, attacker);
  const hit = state.heroes.map((hero) =>
    taken.has(hero.id) ? { ...hero, health: hero.health - (taken.get(hero.id) ?? 0) } : hero,
  );
  const fallen = hit.filter(({ health }) => health <= 0);

  if (fallen.length === 0) return { ...state, heroes: hit };

  const { state: next, left } = capture(
    {
      ...state,
      heroes: hit.filter(({ health }) => health > 0),
      gold: state.gold + fallen.reduce((sum, { gold }) => sum + gold, 0),
      chests: state.chests + fallen.filter(({ hasChest }) => hasChest).length,
    },
    fallen,
  );

  return { ...next, remains: Math.min(REMAINS_MOST, next.remains + left.length) };
}
