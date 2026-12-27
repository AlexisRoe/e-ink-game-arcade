import { range } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";
import { HEROES, type HeroKind, WAVE_COUNTS } from "./dungeon.constants";
import type { DungeonPuzzle, Group } from "./dungeon.types";

/** Number of different seeds. */
export const SEEDS = 2 ** 31;

/** Start value and factors that mix the bits of a hash (FNV-1a and MurmurHash3). */
const HASH = { start: 0x811c9dc5, prime: 0x01000193, mixers: [0x85ebca6b, 0xc2b2ae35] } as const;

/**
 * Random integer in [0, limit) that always is the same for the same keys, so that a round can be
 * replayed.
 */
export function drawAt(limit: number, ...keys: readonly number[]): number {
  let hash: number = HASH.start;

  for (const key of keys) {
    hash = Math.imul(hash ^ key, HASH.prime);

    for (const mixer of HASH.mixers) hash = Math.imul(hash ^ (hash >>> 15), mixer);
  }

  return ((hash ^ (hash >>> 16)) >>> 0) % limit;
}

/** What waves are like. */
const THEMES = ["crowd", "elite", "thieves", "mixed"] as const;

/** Health of all heroes of a wave: of the first two, and how it grows from there. */
const HEALTH = { first: [18, 28], base: 34, growth: 15 } as const;

/** Lowest and highest share of it in per cent, in a calm wave and in a hard one. */
const SWINGS = { calm: [55, 80], hard: [90, 125] } as const;

/** Health of a hero in a crowd, compared with an ordinary one. */
const CROWD_STRENGTH = 0.7;

/** Share of its health an elite wave has: a single strong hero is harder to stop. */
const ELITE_SHARE = 0.7;

/** Health from which an elite wave is led by a champion. */
const CHAMPION_HEALTH = 60;

/** Share of its health a wave of thieves has, because they are fast. */
const THIEVES_SHARE = 0.75;

/** As many heroes of a kind as have this health together, but at least one. */
const group = (kind: HeroKind, health: number, strength = 1): Group => ({
  kind,
  count: Math.max(1, Math.round(health / (HEROES[kind].health * strength))),
  strength,
});

/** Heroes of a wave with this health together. */
function heroesOf(theme: (typeof THEMES)[number], health: number, randomInt: RandomInt): Group[] {
  switch (theme) {
    case "crowd":
      return [group("warrior", health, CROWD_STRENGTH)];
    case "elite": {
      const kind = health >= CHAMPION_HEALTH ? "champion" : "knight";
      const count = 1 + randomInt(2);
      const strength = (health * ELITE_SHARE) / (HEROES[kind].health * count);

      return [{ kind, count, strength: Math.round(strength * 10) / 10 }];
    }
    case "thieves":
      return [
        group("thief", health * THIEVES_SHARE * 0.7),
        group("warrior", health * THIEVES_SHARE * 0.3),
      ];
    case "mixed":
      return [
        group("knight", health * 0.4),
        group("cleric", health * 0.2),
        group("warrior", health * 0.4),
      ];
  }
}

/** Waves to beat in a round; without end in an endless one. */
export const waveCount = ({ length }: Pick<DungeonPuzzle, "length">): number => WAVE_COUNTS[length];

/**
 * A wave of a round, counted from 0; empty after the last one. Waves get stronger over time, but
 * calm and hard ones take turns at random, and no two in a row are alike. The last one is led by a
 * champion. The result only depends on the puzzle, so waves can be asked for in any order.
 */
export function waveOf(puzzle: DungeonPuzzle, index: number): readonly Group[] {
  const { seed } = puzzle;
  const last = waveCount(puzzle) - 1;

  if (index > last) return [];

  let groups: Group[] = [];
  let theme: (typeof THEMES)[number] = "crowd";
  let wasHard = false;

  // What a wave is like depends on the ones before it.
  for (const wave of range(index + 1)) {
    const randomInt: RandomInt = (limit) => drawAt(limit, seed, wave, draws++);
    let draws = 0;
    const first = HEALTH.first[wave];

    if (first !== undefined) {
      groups = [group("warrior", first)];
      continue;
    }

    const health = HEALTH.base + HEALTH.growth * (wave - HEALTH.first.length);

    if (wave === last) {
      groups = [group("champion", 0), ...heroesOf("mixed", health / 2, randomInt)];
      continue;
    }

    // A hard wave is always followed by a calm one.
    const isHard: boolean = !wasHard && randomInt(3) > 0;
    const [least, most] = isHard ? SWINGS.hard : SWINGS.calm;
    const share = (least + randomInt(most - least + 1)) / 100;
    const others = THEMES.filter((other) => other !== theme);
    theme = others[randomInt(others.length)] ?? "mixed";
    wasHard = isHard;
    groups = heroesOf(theme, health * share, randomInt);
  }

  return groups;
}
