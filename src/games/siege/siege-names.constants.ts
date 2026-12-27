import type { EnemyKind, TowerKind } from "./siege.utils";

/** Display names of the towers. */
export const TOWER_NAMES: Readonly<Record<TowerKind, string>> = {
  archers: "Archers",
  ballista: "Ballista",
  catapult: "Catapult",
};

/** Display names of the enemies. */
export const ENEMY_NAMES: Readonly<Record<EnemyKind, string>> = {
  soldier: "Soldier",
  rider: "Rider",
  knight: "Knight",
  ram: "Ram",
};
