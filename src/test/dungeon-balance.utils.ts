import { type Building, MAX_LEVEL, TILES } from "@/games/dungeon-master/dungeon.constants";
import type { DungeonPuzzle, DungeonState, WorkAction } from "@/games/dungeon-master/dungeon.types";
import { apply, obstacle, outcome, start } from "@/games/dungeon-master/dungeon.utils";
import { bestWork, create, type Setup } from "@/games/dungeon-master/dungeon-create.utils";
import { damageOf } from "@/games/dungeon-master/dungeon-damage.utils";
import { basePriceOf, priceOf } from "@/games/dungeon-master/dungeon-economy.utils";
import { effectOf } from "@/games/dungeon-master/dungeon-effect.utils";
import { heroWay } from "@/games/dungeon-master/dungeon-map.utils";
import { isInRock } from "@/games/dungeon-master/dungeon-rooms.utils";
import { SEEDS } from "@/games/dungeon-master/dungeon-waves.utils";
import { range, withItem } from "@/utils/grid.utils";
import { seededRandom } from "./random.utils";

/** How a simulated player spends its gold. */
export interface Plan {
  /** `simple` is the plan of the game itself; else only these kinds are built and improved. */
  readonly kinds: "simple" | readonly Building[];
  /** Built once each, before anything else is bought. */
  readonly extras: readonly Building[];
  /** Waves to beat before the first extra is bought. */
  readonly extrasFrom: number;
}

/** What happened in one simulated round. */
export interface RoundReport {
  /** Won, or as many waves beaten as were asked for. */
  readonly isWon: boolean;
  /** Waves beaten. */
  readonly beaten: number;
  /** Per started wave: its steps, and the chests and lives that were lost in it. */
  readonly waves: readonly { readonly steps: number; readonly losses: number }[];
  /** Skips that reached their limit: heroes were held up for very long. */
  readonly stalls: number;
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

/** What a plan does next, or null when it is done until the next wave. */
function nextWork(state: DungeonState, plan: Plan, bought: number): [WorkAction | null, number] {
  const extra = state.beaten >= plan.extrasFrom ? plan.extras[bought] : undefined;

  if (extra) {
    // It saves up: nothing else is bought before the extra.
    if (priceOf(state, extra) > state.gold) return [null, bought];

    const work = extraWork(state, extra);

    if (work) return [work, bought + 1];
  }

  return [plan.kinds === "simple" ? bestWork(state) : greedyWork(state, plan.kinds), bought];
}

/** Plays one round. Everything is bought between waves, and lightning is not used. */
export function playRound(puzzle: DungeonPuzzle, plan: Plan, mostWaves: number): RoundReport {
  const waves: { steps: number; losses: number }[] = [];
  let state = start(puzzle);
  let bought = 0;
  let stalls = 0;
  let before = state.chests + state.life;

  while (!outcome(state) && state.beaten < mostWaves) {
    const [work, count] = state.isWave ? [null, bought] : nextWork(state, plan, bought);
    const next = apply(state, work ?? { type: state.isGateOpen ? "finish" : "open" });

    if (!next) throw new Error("The plan did something illegal");

    bought = count;

    if (!work && state.isGateOpen) {
      if (next.beaten > state.beaten || outcome(next)) {
        const left = next.chests + next.life;
        waves.push({ steps: next.step, losses: before - left });
        before = left;
      } else stalls++;
    }

    state = next;
  }

  return { isWon: outcome(state) !== "lost", beaten: state.beaten, waves, stalls };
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
