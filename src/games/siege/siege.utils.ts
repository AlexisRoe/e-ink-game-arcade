import type { Outcome } from "@/arcade/game.types";
import { isIndexList, isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { neighbours, ORTHOGONAL, range, withItem } from "@/utils/grid.utils";

/** Size of the land. */
export const LAND = { cols: 10, rows: 7 } as const;

/** Number of tiles. */
export const TILES = LAND.cols * LAND.rows;

/** Hearts of the castle at the start. */
export const HEARTS = 5;

/** Gold at the start. */
const START_GOLD = 12;

/** Gold after every wave. */
const WAVE_GOLD = 5;

/** Highest level of a tower. */
export const MAX_LEVEL = 3;

/** Points per heart left at the end. */
const HEART_SCORE = 20;

/** Kinds of towers. */
export const TOWER_KINDS = ["archers", "ballista", "catapult"] as const;

/** Kind of a tower. */
export type TowerKind = (typeof TOWER_KINDS)[number];

/** What a tower can do. */
interface TowerPower {
  /** Gold to build it, and for every further level. */
  readonly cost: number;
  /** Tiles it reaches in every direction, also diagonally. */
  readonly reach: number;
  /** Damage per step and level. */
  readonly damage: number;
  /** Hits every enemy in reach instead of only the first. */
  readonly hitsAll: boolean;
}

/** All towers. */
export const TOWERS: Readonly<Record<TowerKind, TowerPower>> = {
  archers: { cost: 4, reach: 2, damage: 1, hitsAll: false },
  ballista: { cost: 9, reach: 3, damage: 2, hitsAll: false },
  catapult: { cost: 8, reach: 1, damage: 1, hitsAll: true },
};

/** Kinds of enemies. */
export type EnemyKind = "soldier" | "rider" | "knight" | "ram";

/** What an enemy can do. */
interface EnemyPower {
  /** Health before the level of difficulty is applied. */
  readonly health: number;
  /** Tiles per step; one half means every other step. */
  readonly speed: number;
  /** Gold for defeating it. */
  readonly gold: number;
  /** Hearts it takes from the castle. */
  readonly harm: number;
}

/** All enemies. */
export const ENEMIES: Readonly<Record<EnemyKind, EnemyPower>> = {
  soldier: { health: 4, speed: 1, gold: 1, harm: 1 },
  rider: { health: 4, speed: 2, gold: 1, harm: 1 },
  knight: { health: 11, speed: 1, gold: 2, harm: 1 },
  ram: { health: 40, speed: 0.5, gold: 4, harm: 3 },
};

/** Enemies per wave in the order they come. */
export const WAVES: readonly (readonly (readonly [EnemyKind, number])[])[] = [
  [["soldier", 4]],
  [["soldier", 6]],
  [
    ["rider", 5],
    ["soldier", 6],
  ],
  [
    ["knight", 6],
    ["soldier", 6],
  ],
  [
    ["rider", 10],
    ["knight", 7],
  ],
  [
    ["ram", 2],
    ["knight", 8],
    ["rider", 8],
  ],
];

/** Factor for the health of the enemies per level of difficulty. */
export const LEVELS = { easy: 1.4, normal: 2.2, hard: 3 } as const;

/** Level of difficulty. */
export type Level = keyof typeof LEVELS;

/** The land of a round. */
export interface SiegePuzzle {
  /** Level of difficulty. */
  readonly level: Level;
  /** Tiles of the road from the edge to the castle, which is the last one. */
  readonly road: readonly number[];
}

/** A tower on the land. */
export interface Tower {
  /** What it is. */
  readonly kind: TowerKind;
  /** From 1 to {@link MAX_LEVEL}. */
  readonly level: number;
}

/** An enemy on the road. */
export interface Enemy {
  /** What it is. */
  readonly kind: EnemyKind;
  /** Health left. */
  readonly health: number;
  /** Index of its tile on the road. */
  readonly at: number;
}

/**
 * Builds or improves a tower, starts the next wave, plays one step of it, or plays the rest
 * of the wave at once.
 */
export type SiegeAction =
  | { readonly type: "build"; readonly cell: number; readonly kind: TowerKind }
  | { readonly type: "upgrade"; readonly cell: number }
  | { readonly type: "horn" | "step" | "finish" };

/** Position of a round. */
export interface SiegeState extends SiegePuzzle {
  /** Gold to spend. */
  readonly gold: number;
  /** Hearts of the castle. */
  readonly hearts: number;
  /** Waves beaten back. */
  readonly wave: number;
  /** A wave is on the road. */
  readonly isFighting: boolean;
  /** Tower per tile. */
  readonly towers: readonly (Tower | null)[];
  /** Enemies on the road. */
  readonly enemies: readonly Enemy[];
  /** Enemies of this wave that are still to come. */
  readonly queue: readonly EnemyKind[];
  /** Steps of this wave. */
  readonly step: number;
  /** Towers built and improved in the whole round. */
  readonly builds: number;
  /** Of these, the ones since the last wave; they can be taken back. */
  readonly newBuilds: number;
}

/** Health of a new enemy. */
export const healthOf = (kind: EnemyKind, level: Level): number =>
  Math.round(ENEMIES[kind].health * LEVELS[level]);

/** True when a tower on `cell` with this reach can hit the tile `target`. */
export function isInReach(cell: number, target: number, reach: number): boolean {
  const { cols } = LAND;

  return (
    Math.abs((cell % cols) - (target % cols)) <= reach &&
    Math.abs(Math.floor(cell / cols) - Math.floor(target / cols)) <= reach
  );
}

/** Number of road tiles a tower on `cell` can hit; the castle itself does not count. */
export const coverage = (road: readonly number[], cell: number, reach: number): number =>
  road.slice(0, -1).filter((tile) => isInReach(cell, tile, reach)).length;

/** True for a stored road of connected tiles. */
export function isPuzzle(value: unknown): value is SiegePuzzle {
  if (!isObject(value) || !isOneOf(value.level, Object.keys(LEVELS))) return false;

  const { road } = value;

  return (
    isIndexList(road, TILES) &&
    road.length > LAND.cols &&
    road.every(
      (cell, index) =>
        index === 0 || neighbours(LAND, cell, ORTHOGONAL).includes(road[index - 1] as number),
    )
  );
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is SiegeAction {
  if (!isObject(value)) return false;

  if (isOneOf(value.type, ["horn", "step", "finish"])) return true;

  return (
    isInt(value.cell, 0, TILES - 1) &&
    (value.type === "upgrade" || (value.type === "build" && isOneOf(value.kind, TOWER_KINDS)))
  );
}

/** Land without towers. */
export function start({ level, road }: SiegePuzzle): SiegeState {
  return {
    level,
    road,
    gold: START_GOLD,
    hearts: HEARTS,
    wave: 0,
    isFighting: false,
    towers: range(TILES).map(() => null),
    enemies: [],
    queue: [],
    step: 0,
    builds: 0,
    newBuilds: 0,
  };
}

/** Lost without hearts, won when every wave is beaten back. */
export function outcome({ hearts, wave }: SiegeState): Outcome | null {
  if (hearts <= 0) return "lost";

  return wave === WAVES.length ? "won" : null;
}

/** Tiles an enemy moves in this step. */
function tilesInStep(kind: EnemyKind, step: number): number {
  const { speed } = ENEMIES[kind];

  return speed < 1 ? Number(step % Math.round(1 / speed) === 0) : speed;
}

/** Lets every tower shoot once. Towers aim at the enemy that is closest to the castle. */
function shoot({ road, towers }: SiegeState, enemies: readonly Enemy[]): Enemy[] {
  let left = [...enemies];

  for (const [cell, tower] of towers.entries()) {
    if (!tower) continue;

    const { reach, damage, hitsAll } = TOWERS[tower.kind];
    const inReach = left.filter(({ at }) => isInReach(cell, road[at] as number, reach));
    const first = inReach.reduce<Enemy | undefined>(
      (best, enemy) => (best && best.at >= enemy.at ? best : enemy),
      undefined,
    );
    const hit = hitsAll ? inReach : first ? [first] : [];
    left = left
      .map((enemy) =>
        hit.includes(enemy) ? { ...enemy, health: enemy.health - damage * tower.level } : enemy,
      )
      .filter(({ health }) => health > 0);
  }

  return left;
}

/** One step of a wave: enemies walk, the next one appears, and towers shoot. */
function playStep(state: SiegeState): SiegeState {
  const { road, level, queue } = state;
  const step = state.step + 1;
  const castle = road.length - 1;
  const walked = state.enemies.map((enemy) => ({
    ...enemy,
    at: enemy.at + tilesInStep(enemy.kind, step),
  }));
  const harm = walked
    .filter(({ at }) => at >= castle)
    .reduce((sum, { kind }) => sum + ENEMIES[kind].harm, 0);
  const onRoad = walked.filter(({ at }) => at < castle);
  const [next, ...rest] = queue;

  if (next) onRoad.push({ kind: next, health: healthOf(next, level), at: 0 });

  const enemies = shoot(state, onRoad);
  const total = (list: readonly Enemy[]) =>
    list.reduce((sum, { kind }) => sum + ENEMIES[kind].gold, 0);
  const isOver = enemies.length === 0 && rest.length === 0;
  const hearts = Math.max(0, state.hearts - harm);

  return {
    ...state,
    step,
    enemies,
    queue: rest,
    hearts,
    gold: state.gold + total(onRoad) - total(enemies) + (isOver ? WAVE_GOLD : 0),
    wave: state.wave + (isOver && hearts > 0 ? 1 : 0),
    isFighting: !isOver && hearts > 0,
  };
}

/** Pays for a tower and puts it on the land; null without enough gold. */
function place(state: SiegeState, cell: number, tower: Tower): SiegeState | null {
  const gold = state.gold - TOWERS[tower.kind].cost;

  return gold < 0
    ? null
    : {
        ...state,
        gold,
        towers: withItem(state.towers, cell, tower),
        builds: state.builds + 1,
        newBuilds: state.newBuilds + 1,
      };
}

/** Builds between the waves, and lets a wave run. */
export function apply(state: SiegeState, action: SiegeAction): SiegeState | null {
  if (outcome(state)) return null;

  if (action.type === "step" || action.type === "finish") {
    if (!state.isFighting) return null;

    let next = playStep(state);

    while (action.type === "finish" && next.isFighting) next = playStep(next);

    return next;
  }

  if (state.isFighting) return null;

  switch (action.type) {
    case "build":
      return state.towers[action.cell] || state.road.includes(action.cell)
        ? null
        : place(state, action.cell, { kind: action.kind, level: 1 });
    case "upgrade": {
      const tower = state.towers[action.cell];

      return tower && tower.level < MAX_LEVEL
        ? place(state, action.cell, { ...tower, level: tower.level + 1 })
        : null;
    }
    case "horn":
      return {
        ...state,
        isFighting: true,
        queue: (WAVES[state.wave] ?? []).flatMap(([kind, count]) =>
          new Array<EnemyKind>(count).fill(kind),
        ),
        step: 0,
        newBuilds: 0,
      };
  }
}

/** Points for the hearts that are left: 100 for an untouched castle. */
export const score = ({ hearts }: SiegeState): number => hearts * HEART_SCORE;
