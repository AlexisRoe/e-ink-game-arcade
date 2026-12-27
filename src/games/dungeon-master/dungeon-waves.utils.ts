import type { RandomInt } from "@/utils/random.utils";
import { BOSSES, HEROES, type HeroKind, WAVE_COUNTS, WAVES } from "./dungeon.constants";
import type { DungeonPuzzle, DungeonState, Group } from "./dungeon.types";
import { scenarioOf } from "./dungeon-scenarios.utils";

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

/**
 * Health of all heroes of a wave: of the first two, and how it grows from there, more slowly in a
 * short round, which has less time to build. Waves after the twelfth also grow by a factor, so that
 * every endless round ends.
 */
const HEALTH = {
  first: [18, 28],
  base: 34,
  growth: 15,
  shortGrowth: 12,
  lateFactor: 1.1,
} as const;

/**
 * A wave with a boss: its share of the usual health of a wave, also in a short round and on the hard
 * level, how much more it has at least than the strongest wave before it, and the share of its
 * health that the boss has.
 */
const FINALE = {
  share: 1.6,
  shortShare: 1.2,
  hardShare: 1.3,
  overStrongest: 1.02,
  boss: 0.3,
} as const;

/** Most heroes of a kind in a wave. If there would be more, they are stronger instead. */
const MOST_OF_A_KIND = 50;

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
function group(kind: HeroKind, health: number, strength = 1, round = Math.round): Group {
  const count = Math.max(1, round(health / (HEROES[kind].health * strength)));

  if (count <= MOST_OF_A_KIND) return { kind, count, strength };

  return {
    kind,
    count: MOST_OF_A_KIND,
    strength: Math.ceil((health / (HEROES[kind].health * MOST_OF_A_KIND)) * 10) / 10,
  };
}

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
        // Half of the time, paladins come instead of knights.
        group(randomInt(2) === 0 ? "knight" : "paladin", health * 0.4),
        group("cleric", health * 0.2),
        group("warrior", health * 0.4),
      ];
  }
}

/** Waves to beat in a round; without end in an endless one. */
export const waveCount = (
  puzzle: Pick<DungeonPuzzle, "length"> & Partial<Pick<DungeonPuzzle, "scenario">>,
): number => scenarioOf(puzzle)?.waves.length ?? WAVE_COUNTS[puzzle.length];

/** What waves follow from. */
type WavePuzzle = Pick<DungeonPuzzle, "seed" | "length" | "level">;

/**
 * Hard level: the first wave with tougher heroes, counted from 0, and the factor for their health.
 * It is the last wave of a short round, and waves with a boss stay as they are.
 */
const TOUGH = { from: 7, factor: 1.45 } as const;

/** Archers: the first wave they can join, and the share of the health of the warriors they get. */
const ARCHERS = { from: 3, share: 0.5 } as const;

/** Turns a part of the warriors of a wave into archers. */
const withArchers = (groups: readonly Group[]): Group[] =>
  groups.flatMap((each) => {
    if (each.kind !== "warrior") return [each];

    const health = healthOfWave([each]);

    return [
      group("warrior", health * (1 - ARCHERS.share), each.strength),
      group("archer", health * ARCHERS.share, each.strength),
    ];
  });

/** True for a wave that is led by a boss: the last one, and every twelfth of an endless round. */
const isFinale = ({ length }: WavePuzzle, wave: number): boolean =>
  (wave + 1) % (length === "endless" ? WAVES : WAVE_COUNTS[length]) === 0;

/** Health a wave has before its share is drawn. */
function healthAt({ length }: WavePuzzle, wave: number): number {
  const growth = length === "8" ? HEALTH.shortGrowth : HEALTH.growth;
  const late = HEALTH.lateFactor ** Math.max(0, wave - WAVES + 1);

  return (HEALTH.base + growth * (wave - HEALTH.first.length)) * late;
}

/**
 * How much tougher every hero of a wave is on the hard level. They bring no more gold for it: a wave
 * with more heroes would pay for its own defence.
 */
const toughnessAt = ({ level }: WavePuzzle, wave: number): number =>
  level === "hard" && wave >= TOUGH.from ? TOUGH.factor : 1;

/** Health of all heroes of a wave together, before the level of difficulty is applied. */
export const healthOfWave = (groups: readonly Group[]): number =>
  groups.reduce(
    (sum, { kind, count, strength, toughness = 1 }) =>
      sum + count * HEROES[kind].health * strength * toughness,
    0,
  );

/** Share of the usual health of a wave that one with a boss has. */
function finaleShare({ length, level }: WavePuzzle): number {
  if (length === "8") return FINALE.shortShare;

  return level === "hard" ? FINALE.hardShare : FINALE.share;
}

/** A boss and its escort. Warriors fill up what rounding leaves open, so it never is too weak. */
function finaleOf(health: number, randomInt: RandomInt): Group[] {
  const kind = BOSSES[randomInt(BOSSES.length)] ?? "golem";
  const strength = Math.round(((health * FINALE.boss) / HEROES[kind].health) * 10) / 10;
  const boss: Group = { kind, count: 1, strength };
  const escort = heroesOf("mixed", health - healthOfWave([boss]), randomInt).slice(0, -1);
  const rest = health - healthOfWave([boss, ...escort]);

  return [boss, ...escort, group("warrior", rest, 1, Math.ceil)];
}

/** The waves of a round that were asked for so far, and what the next one depends on. */
interface Chain {
  /** Seed, length and level they were drawn for. */
  readonly puzzle: WavePuzzle;
  /** The waves, from the first one on. */
  readonly waves: (readonly Group[])[];
  /** What the last one was like. */
  theme: (typeof THEMES)[number];
  /** The last one was a hard one. */
  wasHard: boolean;
  /** Health of the strongest one. */
  strongest: number;
}

/** Draws the next wave. */
function nextWave(chain: Chain): readonly Group[] {
  const { puzzle, waves, theme, wasHard } = chain;
  const wave = waves.length;
  let draws = 0;
  const randomInt: RandomInt = (limit) => drawAt(limit, puzzle.seed, wave, draws++);
  const first = HEALTH.first[wave];

  if (first !== undefined) return [group("warrior", first)];

  const health = healthAt(puzzle, wave);

  if (isFinale(puzzle, wave)) {
    chain.wasHard = true;

    return finaleOf(
      Math.max(health * finaleShare(puzzle), chain.strongest * FINALE.overStrongest),
      randomInt,
    );
  }

  // A hard wave is always followed by a calm one.
  const isHard = !wasHard && randomInt(3) > 0;
  const [least, most] = isHard ? SWINGS.hard : SWINGS.calm;
  const share = (least + randomInt(most - least + 1)) / 100;
  const others = THEMES.filter((other) => other !== theme);
  chain.theme = others[randomInt(others.length)] ?? "mixed";
  chain.wasHard = isHard;

  const drawn = heroesOf(chain.theme, health * share, randomInt);
  // Drawn last, so that everything else in the wave does not depend on it.
  const groups = wave >= ARCHERS.from && randomInt(2) === 0 ? withArchers(drawn) : drawn;
  const toughness = toughnessAt(puzzle, wave);

  return toughness === 1 ? groups : groups.map((each) => ({ ...each, toughness }));
}

/** Starts the waves of a round. */
const chainFor = ({ seed, length, level }: WavePuzzle): Chain => ({
  puzzle: { seed, length, level },
  waves: [],
  theme: "crowd",
  wasHard: false,
  strongest: 0,
});

/**
 * The waves of the round that was asked for last. The panel asks at every drawing, and every wave
 * depends on all before it. They follow from the seed, the length and the level alone, so keeping
 * them never changes a result.
 */
let latest = chainFor({ seed: 0, length: "12", level: "easy" });

/**
 * A wave of a round, counted from 0; empty after the last one. Waves get stronger over time, but
 * calm and hard ones take turns at random, and no two in a row are alike. The last one is led by a
 * boss and is the strongest. The result only depends on the puzzle, so waves can be asked for in
 * any order.
 */
export function waveOf(
  puzzle: WavePuzzle & Partial<Pick<DungeonPuzzle, "scenario">>,
  index: number,
): readonly Group[] {
  const scenario = scenarioOf(puzzle);

  if (scenario) return scenario.waves[index] ?? [];

  if (index >= waveCount(puzzle)) return [];

  const { seed, length, level } = latest.puzzle;

  if (seed !== puzzle.seed || length !== puzzle.length || level !== puzzle.level) {
    latest = chainFor(puzzle);
  }

  while (latest.waves.length <= index) {
    const groups = nextWave(latest);
    latest.waves.push(groups);
    latest.strongest = Math.max(latest.strongest, healthOfWave(groups));
  }

  return latest.waves[index] ?? [];
}

/** True when a paladin is in the wave that is inside or comes next. It ignores gold chests. */
export const hasPaladin = (
  state: WavePuzzle & Pick<DungeonState, "beaten"> & Partial<Pick<DungeonState, "scenario">>,
): boolean => waveOf(state, state.beaten).some(({ kind }) => kind === "paladin");
