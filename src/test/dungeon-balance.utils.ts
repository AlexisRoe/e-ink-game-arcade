import {
  type Building,
  LIFE,
  MAX_LEVEL,
  SKIP_STEPS,
  TILES,
} from "@/games/dungeon-master/dungeon.constants";
import type {
  DungeonAction,
  DungeonPuzzle,
  DungeonState,
  WorkAction,
} from "@/games/dungeon-master/dungeon.types";
import { apply, obstacle, outcome, start } from "@/games/dungeon-master/dungeon.utils";
import { bestWork, create, type Setup } from "@/games/dungeon-master/dungeon-create.utils";
import { damageOf } from "@/games/dungeon-master/dungeon-damage.utils";
import { basePriceOf, canClose, priceOf } from "@/games/dungeon-master/dungeon-economy.utils";
import { effectOf } from "@/games/dungeon-master/dungeon-effect.utils";
import { distancesTo, heroWay } from "@/games/dungeon-master/dungeon-map.utils";
import { isRunning } from "@/games/dungeon-master/dungeon-raid.utils";
import { isInRock } from "@/games/dungeon-master/dungeon-rooms.utils";
import { canRansom, canTrade, sacrificeOf } from "@/games/dungeon-master/dungeon-support.utils";
import { SEEDS } from "@/games/dungeon-master/dungeon-waves.utils";
import { range, withItem } from "@/utils/grid.utils";
import { mixedWork } from "./dungeon-mixed-plan.utils";
import { seededRandom } from "./random.utils";

/** How a simulated player spends its gold. */
export interface Plan {
  /**
   * `simple` is the plan of the game itself, `mixed` weighs everything against each other; else only
   * these kinds are built and improved.
   */
  readonly kinds: "simple" | "mixed" | readonly Building[];
  /** Kinds a mixed plan does without. */
  readonly without: readonly Building[];
  /** Built once each, before anything else is bought. */
  readonly extras: readonly Building[];
  /** Waves to beat before the first extra is bought. */
  readonly extrasFrom: number;
  /** Lets heroes in one by one, as far as the gate allows it. */
  readonly isCareful: boolean;
}

/** What happened in one simulated round. */
export interface RoundReport {
  /** Won, or as many waves beaten as were asked for. */
  readonly isWon: boolean;
  /** Waves beaten. */
  readonly beaten: number;
  /** Per started wave: its steps, and the chests and lives that were lost in it. */
  readonly waves: readonly { readonly steps: number; readonly losses: number }[];
  /** Waves that took longer than one skip: heroes were held up for very long. */
  readonly stalls: number;
  /** Gold in the buildings at the end, by kind. */
  readonly spent: Readonly<Partial<Record<Building, number>>>;
}

/** Part of the way at which an extra stands that affects no tile of the way. */
const EXTRA_PLACE = 0.6;

/** The action that builds something, or null when it is not possible. */
const build = (state: DungeonState, kind: Building, cell: number): WorkAction | null => {
  const action = { type: "build", kind, cell } as const;

  return obstacle(state, action) ? null : action;
};

/** State in which something stands on a tile for nothing, to look at its effect. */
const imagined = (state: DungeonState, kind: Building, cell: number): DungeonState => ({
  ...state,
  built: withItem(state.built, cell, { kind, level: 1, health: 1, readyAt: 0, held: 0 }),
});

/** Tiles of the way that something would affect. */
function covered(state: DungeonState, way: readonly number[], cell: number): number {
  const tiles = effectOf(state, cell)?.tiles ?? [];

  return way.filter((tile) => tiles.includes(tile)).length;
}

/** The affordable building of these kinds that strikes the most of the way for its gold. */
function greedyWork(state: DungeonState, kinds: readonly Building[]): WorkAction | null {
  const way = heroWay(state);
  let best: WorkAction | null = null;
  let bestValue = 0;

  for (const cell of range(TILES)) {
    const item = state.built[cell];

    for (const kind of kinds) {
      if (item ? item.kind !== kind || item.level === MAX_LEVEL : false) continue;

      if (!isInRock(kind) && !way.includes(cell)) continue;

      const action = item ? ({ type: "improve", cell } as const) : build(state, kind, cell);

      if (!action || (item && obstacle(state, action))) continue;

      const price = item ? basePriceOf(state.master, kind) : Math.max(1, priceOf(state, kind));
      const there = item ? state : imagined(state, kind, cell);
      const level = item?.level ?? 1;
      const damage = damageOf(there, cell) / level;
      // Who does not strike still blocks, so it is worth a little.
      const value = (Math.max(1, damage) * Math.max(1, covered(there, way, cell))) / price;

      if (value > bestValue) {
        best = action;
        bestValue = value;
      }
    }
  }

  return best;
}

/** Where an extra helps the most buildings and affects the most of the way. */
function extraWork(state: DungeonState, kind: Building): WorkAction | null {
  const way = heroWay(state);
  const middle = way[Math.floor(way.length * EXTRA_PLACE)] ?? 0;
  let best: WorkAction | null = null;
  let bestValue = Number.NEGATIVE_INFINITY;

  for (const cell of range(TILES)) {
    const action = build(state, kind, cell);

    if (!action || (!isInRock(kind) && !way.includes(cell))) continue;

    const there = imagined(state, kind, cell);
    const partners = effectOf(there, cell)?.partners.length ?? 0;
    const away = Math.abs(way.indexOf(cell) - way.indexOf(middle)) / TILES;
    const value = partners * way.length + covered(there, way, cell) - away;

    if (value > bestValue) {
      best = action;
      bestValue = value;
    }
  }

  return best;
}

/** What the kinds of a plan do next. */
function workOf(state: DungeonState, { kinds, without }: Plan): WorkAction | null {
  if (kinds === "simple") return bestWork(state);

  return kinds === "mixed" ? mixedWork(state, without) : greedyWork(state, kinds);
}

/** What a plan does next, or null when it is done until the next wave. */
function nextWork(state: DungeonState, plan: Plan, bought: number): [WorkAction | null, number] {
  // In a fork every plan closes a branch first, like the plan of the game.
  if (state.shape === "fork" && state.works === 0) {
    const fill = bestWork(state);

    if (fill?.type === "fill") return [fill, bought];
  }

  const extra = state.beaten >= plan.extrasFrom ? plan.extras[bought] : undefined;

  if (extra) {
    // It saves up: nothing else is bought before the extra.
    if (priceOf(state, extra) > state.gold) return [null, bought];

    const work = extraWork(state, extra);

    if (work) return [work, bought + 1];
  }

  return [workOf(state, plan), bought];
}

/** Steps to a goal from which a hero is worth a bolt. */
const CLOSE = 3;

/** Heroes on a tile that are always worth a bolt. */
const CROWD = 3;

/** The tile worth a bolt now: a chest on its way out, a hero close to a goal, or a crowd. */
function boltTarget(state: DungeonState): number | null {
  const [toTreasure, toThrone] = [state.treasure, state.throne].map((goal) =>
    distancesTo(state, goal),
  );
  const worth = (at: number) => {
    const here = state.heroes.filter((hero) => hero.at === at);
    const isUrgent =
      here.some(({ hasChest }) => hasChest) ||
      Math.min(toTreasure?.[at] ?? CLOSE, toThrone?.[at] ?? CLOSE) < CLOSE;

    return isUrgent || here.length >= CROWD ? here.length + (isUrgent ? CROWD : 0) : 0;
  };
  const [best] = [...new Set(state.heroes.map(({ at }) => at))].sort((a, b) => worth(b) - worth(a));

  return best !== undefined && worth(best) > 0 ? best : null;
}

/** What a player does between two steps besides building: prisoners, an altar and lightning. */
function reaction(state: DungeonState): DungeonAction | null {
  const prison = range(TILES).find((cell) => canRansom(state, cell));

  if (prison !== undefined) {
    if (canTrade(state, prison)) return { type: "trade", cell: prison };

    // With a life missing it waits for a second prisoner.
    if (state.life === LIFE) return { type: "ransom", cell: prison };
  }

  if (!state.isWave || state.heroes.length === 0) return null;

  const cell = boltTarget(state);

  if (cell === null) return null;

  if (state.bolts > 0) return { type: "bolt", cell };

  const [victim] = range(TILES)
    .filter((at) => sacrificeOf(state, at) > 0)
    .sort((a, b) => basePrice(state, a) - basePrice(state, b));

  return victim === undefined ? null : { type: "sacrifice", cell: victim };
}

/** Price of what stands on a tile. */
const basePrice = ({ built, master }: DungeonState, cell: number): number => {
  const item = built[cell];

  return item ? basePriceOf(master, item.kind) * item.level : 0;
};

/** Moves the gate for a careful player: open while nobody is inside, closed behind each hero. */
function gateMove(state: DungeonState): DungeonAction | null {
  if (state.heroes.length === 0) return state.isGateOpen ? null : { type: "open" };

  return state.isGateOpen && canClose(state) ? { type: "close" } : null;
}

/** Most steps of a wave before it counts as stalled. */
const MOST_STEPS = SKIP_STEPS;

/**
 * Plays one round. Everything is bought between waves; prisoners, altars and lightning are used.
 * `prelude` is played first, and `onAction` gets every action.
 */
export function playRound(
  puzzle: DungeonPuzzle,
  plan: Plan,
  mostWaves: number,
  prelude: readonly DungeonAction[] = [],
  onAction?: (action: DungeonAction) => void,
): RoundReport {
  const first = [...prelude];
  const waves: { steps: number; losses: number }[] = [];
  let state = start(puzzle);
  let bought = 0;
  let stalls = 0;
  let worst = 0;
  let before = state.chests + state.life;

  while (!outcome(state) && state.beaten < mostWaves) {
    const isBusy = state.isWave || first.length > 0;
    const [work, count] = isBusy ? [null, bought] : nextWork(state, plan, bought);
    const action: DungeonAction = first.shift() ??
      work ??
      reaction(state) ??
      (plan.isCareful ? gateMove(state) : null) ?? { type: isRunning(state) ? "step" : "open" };
    const next = apply(state, action);

    if (!next) throw new Error(`The plan did something illegal: ${JSON.stringify(action)}`);

    onAction?.(action);
    bought = count;
    // Traded lives do not hide what a wave took.
    if (action.type === "trade") before += next.life - state.life;

    if (state.isWave) worst = Math.max(worst, state.step);

    if (next.beaten > state.beaten || outcome(next)) {
      const left = next.chests + next.life;
      waves.push({ steps: next.step, losses: before - left });
      before = left;
      stalls += Number(worst > MOST_STEPS);
      worst = 0;
    }

    state = next;
  }

  const spent: Partial<Record<Building, number>> = {};

  for (const [cell, item] of state.built.entries()) {
    if (item) spent[item.kind] = (spent[item.kind] ?? 0) + basePrice(state, cell);
  }

  return { isWon: outcome(state) !== "lost", beaten: state.beaten, waves, stalls, spent };
}

/** Added to the number of a round to draw its waves independently of its mountain. */
const WAVE_SEEDS = 1_000_003;

/**
 * Plays the rounds `from` up to `to`. A mountain comes from the game itself, but its waves are drawn
 * again, so that the rounds were not chosen to be winnable (ADR 0012).
 */
export const simulate = (
  setup: Setup,
  plan: Plan,
  mostWaves: number,
  from: number,
  to: number,
): RoundReport[] =>
  range(to - from).map((i) => {
    const number = from + i + 1;
    const puzzle = create(setup, seededRandom(number));

    return playRound(
      { ...puzzle, seed: seededRandom(number + WAVE_SEEDS)(SEEDS) },
      plan,
      mostWaves,
    );
  });
