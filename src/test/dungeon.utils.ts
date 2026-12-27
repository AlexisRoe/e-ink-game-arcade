import { RULES } from "@/games/dungeon-master/dungeon.constants";
import type { DungeonPuzzle } from "@/games/dungeon-master/dungeon.types";

/** What is chosen for an ordinary round of Dungeon Master, for mountains written in tests. */
export const CLASSIC = {
  rules: RULES,
  length: "12",
  shape: "corridor",
  master: "classic",
  finds: [],
  scenario: null,
} as const satisfies Partial<DungeonPuzzle>;
