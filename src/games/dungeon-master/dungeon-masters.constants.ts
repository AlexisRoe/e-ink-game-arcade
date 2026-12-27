import type { Building, Master } from "./dungeon.constants";

/** What is different under a dungeon master. */
interface MasterRules {
  /** Factor for the health of the minions. */
  readonly minionHealth: number;
  /** Factor for the price of all traps; prices are rounded up. */
  readonly trapPrice: number;
  /** Prices that replace the usual ones. */
  readonly prices: Readonly<Partial<Record<Building, number>>>;
  /** Has lightning in every wave. */
  readonly hasLightning: boolean;
}

/** The rules of every master. */
export const MASTER_RULES: Readonly<Record<Master, MasterRules>> = {
  classic: { minionHealth: 1, trapPrice: 1, prices: {}, hasLightning: true },
  necromancer: {
    minionHealth: 1,
    trapPrice: 1,
    prices: { necromancer: 8, crypt: 6 },
    hasLightning: false,
  },
  warlord: { minionHealth: 1.3, trapPrice: 1.25, prices: {}, hasLightning: true },
};
