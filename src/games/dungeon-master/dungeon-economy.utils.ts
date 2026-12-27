import { BOLTS, type Building, COSTS, type Master } from "./dungeon.constants";
import type { Built, DungeonState } from "./dungeon.types";
import { fullHealth } from "./dungeon-rooms.utils";

/** Share of the price that is paid back for a removed building. */
const REFUND = 0.5;

/**
 * Price of a building under a master, without anything that changes during a round. Improving costs
 * this again per level, and refunds follow from it.
 */
export const basePriceOf = (_master: Master, kind: Building): number => COSTS[kind];

/** Gold for a new building now; nothing with a voucher. */
export const priceOf = (
  { master, hasVoucher }: Pick<DungeonState, "master" | "built" | "hasVoucher">,
  kind: Building,
): number => (hasVoucher ? 0 : basePriceOf(master, kind));

/** Gold paid back for a removed building; less for a wounded minion or a robbed gold chest. */
export function refundOf(
  { master }: Pick<DungeonState, "master">,
  item: Pick<Built, "kind" | "level" | "health">,
): number {
  const full = fullHealth(item, master);
  const share = full === 0 ? 1 : item.health / full;

  return Math.floor(basePriceOf(master, item.kind) * item.level * REFUND * share);
}

/** Lightning at the start of every wave. */
export const boltsPerWave = ({ extraBolts }: Pick<DungeonState, "master" | "extraBolts">): number =>
  BOLTS.perWave + extraBolts;

/** True when an open gate can be closed now. */
export const canClose = (_state: Pick<DungeonState, "level" | "isWave">): boolean => true;
