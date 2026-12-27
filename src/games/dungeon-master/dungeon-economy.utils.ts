import { BOLTS, type Building, COSTS, type Master, TRAPS, WIZARD_EXTRA } from "./dungeon.constants";
import type { Built, DungeonState } from "./dungeon.types";
import { MASTER_RULES } from "./dungeon-masters.constants";
import { fullHealth } from "./dungeon-rooms.utils";

/** Share of the price that is paid back for a removed building. */
const REFUND = 0.5;

/**
 * Price of a building under a master, without anything that changes during a round. Improving costs
 * this again per level, and refunds follow from it.
 */
export function basePriceOf(master: Master, kind: Building): number {
  const { prices, trapPrice } = MASTER_RULES[master];
  const price = prices[kind] ?? COSTS[kind];

  return (TRAPS as readonly Building[]).includes(kind) ? Math.ceil(price * trapPrice) : price;
}

/** Gold the next wizard costs on top of its price; the fallen ones count too. */
function wizardExtra(built: DungeonState["built"]): number {
  const { first, further } = WIZARD_EXTRA;
  const count = built.filter((item) => item?.kind === "wizard").length;
  const last = first.length - 1;

  return (first[Math.min(count, last)] ?? 0) + Math.max(0, count - last) * further;
}

/** Gold for a new building now; nothing with a voucher. Every further wizard costs more. */
export function priceOf(
  { master, built, hasVoucher }: Pick<DungeonState, "master" | "built" | "hasVoucher">,
  kind: Building,
): number {
  if (hasVoucher) return 0;

  return basePriceOf(master, kind) + (kind === "wizard" ? wizardExtra(built) : 0);
}

/** Gold paid back for a removed building; less for a wounded minion or a robbed gold chest. */
export function refundOf(
  { master }: Pick<DungeonState, "master">,
  item: Pick<Built, "kind" | "level" | "health">,
): number {
  const full = fullHealth(item, master);
  const share = full === 0 ? 1 : item.health / full;

  return Math.floor(basePriceOf(master, item.kind) * item.level * REFUND * share);
}

/** Lightning at the start of every wave. Scrolls help even a master who has none himself. */
export const boltsPerWave = ({
  master,
  extraBolts,
}: Pick<DungeonState, "master" | "extraBolts">): number =>
  (MASTER_RULES[master].hasLightning ? BOLTS.perWave : 0) + extraBolts;

/** True when an open gate can be closed now: on the hard level not during a wave. */
export const canClose = ({ level, isWave }: Pick<DungeonState, "level" | "isWave">): boolean =>
  level !== "hard" || !isWave;
