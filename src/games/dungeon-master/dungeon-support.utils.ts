import { withItem } from "@/utils/grid.utils";
import { ALTAR, BOSSES, LIFE, PRISON, ROOM_REACH, WORKSHOP_DAMAGE } from "./dungeon.constants";
import type { DungeonState, Hero } from "./dungeon.types";
import { hasRoom, reachBetween } from "./dungeon-map.utils";
import { fullHealth, isMinion, restOf } from "./dungeon-rooms.utils";

/** More damage for the trap on `cell`, whatever its level, from a workshop close to it. Several do not add up. */
export const workshopBonus = (state: Pick<DungeonState, "built">, cell: number): number =>
  hasRoom(state, cell, "workshop") ? WORKSHOP_DAMAGE : 0;

/** What is left of defeated heroes after the prisons took theirs. */
interface Captured {
  /** State with the new prisoners. */
  readonly state: DungeonState;
  /** Heroes that were not captured, and so leave remains. */
  readonly left: readonly Hero[];
}

/** Tile of the closest prison in reach of `cell` that has room for one more, or null. */
function freePrison({ built }: DungeonState, cell: number): number | null {
  const free = built.flatMap((item, at) =>
    item?.kind === "prison" && item.held < PRISON.most && reachBetween(at, cell) <= ROOM_REACH
      ? [at]
      : [],
  );

  return free.sort((a, b) => reachBetween(a, cell) - reachBetween(b, cell))[0] ?? null;
}

/** Locks defeated heroes up in prisons close to where they fell. Bosses are never captured. */
export function capture(state: DungeonState, fallen: readonly Hero[]): Captured {
  const left: Hero[] = [];
  let now = state;

  for (const hero of fallen) {
    const isBoss = (BOSSES as readonly string[]).includes(hero.kind);
    const prison = isBoss ? null : freePrison(now, hero.at);
    const item = prison === null ? null : now.built[prison];

    if (prison === null || !item) {
      left.push(hero);
      continue;
    }

    now = { ...now, built: withItem(now.built, prison, { ...item, held: item.held + 1 }) };
  }

  return { state: now, left };
}

/** Prisoners on `cell`; 0 when there is no prison. */
const heldOn = ({ built }: Pick<DungeonState, "built">, cell: number): number =>
  built[cell]?.held ?? 0;

/** The state with this many prisoners fewer on `cell`. */
function release(state: DungeonState, cell: number, count: number): DungeonState {
  const item = state.built[cell];

  return item
    ? { ...state, built: withItem(state.built, cell, { ...item, held: item.held - count }) }
    : state;
}

/** Gold for all prisoners of the prison on `cell`; 0 without any. */
export const ransomOf = (state: Pick<DungeonState, "built">, cell: number): number =>
  heldOn(state, cell) * PRISON.ransom;

/** True when the prison on `cell` holds somebody to sell. Nobody is released during a wave. */
export const canRansom = (state: Pick<DungeonState, "built" | "isWave">, cell: number): boolean =>
  !state.isWave && heldOn(state, cell) > 0;

/**
 * True when the prison on `cell` holds enough heroes for a life, and the master lacks one. Nobody is
 * released during a wave.
 */
export const canTrade = (
  state: Pick<DungeonState, "built" | "life" | "isWave">,
  cell: number,
): boolean => !state.isWave && heldOn(state, cell) >= PRISON.trade && state.life < LIFE;

/** Sells all prisoners of the prison on `cell` for gold; null when it is not possible. */
export const ransom = (state: DungeonState, cell: number): DungeonState | null =>
  canRansom(state, cell)
    ? {
        ...release(state, cell, heldOn(state, cell)),
        gold: state.gold + ransomOf(state, cell),
      }
    : null;

/** Trades prisoners of the prison on `cell` for life of the master; null when not possible. */
export const trade = (state: DungeonState, cell: number): DungeonState | null =>
  canTrade(state, cell)
    ? {
        ...release(state, cell, PRISON.trade),
        life: Math.min(LIFE, state.life + PRISON.life),
      }
    : null;

/** Tile of the closest rested altar in reach of `cell`, or null. */
function readyAltar(state: DungeonState, cell: number): number | null {
  const ready = state.built.flatMap((item, at) =>
    item?.kind === "altar" && reachBetween(at, cell) <= ROOM_REACH && restOf(state, at) === 0
      ? [at]
      : [],
  );

  return ready.sort((a, b) => reachBetween(a, cell) - reachBetween(b, cell))[0] ?? null;
}

/**
 * Lightning the minion on `cell` would bring as a sacrifice; 0 when it is not possible. Only during
 * a wave, because every wave starts with new lightning, and only with enough health, so that no
 * dying minion is a free strike.
 */
export function sacrificeOf(state: DungeonState, cell: number): number {
  const item = state.built[cell];

  if (!state.isWave || !item || !isMinion(item.kind)) return 0;

  const isHealthy = item.health >= fullHealth(item, state.master) * ALTAR.health;

  return isHealthy && readyAltar(state, cell) !== null ? item.level * ALTAR.bolts : 0;
}

/**
 * Sacrifices the minion on `cell` to an altar for lightning; null when it is not possible. Nothing
 * is left of it, so no crypt can revive it, and a bomber does not explode.
 */
export function sacrifice(state: DungeonState, cell: number): DungeonState | null {
  const bolts = sacrificeOf(state, cell);
  const altar = readyAltar(state, cell);
  const item = altar === null ? null : state.built[altar];

  if (bolts === 0 || altar === null || !item) return null;

  const rested = withItem(state.built, altar, { ...item, readyAt: state.clock + ALTAR.rest });

  return { ...state, built: withItem(rested, cell, null), bolts: state.bolts + bolts };
}
