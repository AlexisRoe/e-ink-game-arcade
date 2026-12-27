import {
  ARENA_DAMAGE,
  BALLISTA,
  BLAST,
  BUILDINGS,
  type Building,
  FIGHTERS,
  MAX_LEVEL,
  ROOM_REACH,
  SKELETON,
  SKELETONS_MOST,
  SPELL,
  TILES,
  VENT,
  WORKSHOP_DAMAGE,
} from "@/games/dungeon-master/dungeon.constants";
import type { Built, DungeonState, WorkAction } from "@/games/dungeon-master/dungeon.types";
import { obstacle } from "@/games/dungeon-master/dungeon.utils";
import { basePriceOf, priceOf } from "@/games/dungeon-master/dungeon-economy.utils";
import { heroWay, reachBetween } from "@/games/dungeon-master/dungeon-map.utils";
import { fullHealth, isInRock, isMinion } from "@/games/dungeon-master/dungeon-rooms.utils";
import { linesFrom } from "@/games/dungeon-master/dungeon-walls.utils";
import { range } from "@/utils/grid.utils";

/** Heroes that something hits at once on average, if it hits everybody on its tiles. */
const HIT_AT_ONCE = 1.6;

/** Health that holds a hero up for one more step in front of it. */
const HEALTH_PER_STEP = 14;

/** Share of that time on the first tiles in front of something that blocks. */
const QUEUE = [1, 0.6, 0.3] as const;

/** How much longer minions last with a kitchen, and with a crypt. */
const CARE = { kitchen: 1.35, crypt: 1.35 } as const;

/** Part of a step that a trapdoor adds to every tile in front of it. */
const FALL = 0.35;

/** Waves in which a mine is bought, and the value it then has for its gold. */
const MINE = { from: 3, to: 6, value: 1000 } as const;

/** Kinds this plan has no idea for: they pay off by luck or by timing. */
const IGNORED: readonly Building[] = ["decoy", "prison", "altar"];

/** What a wizard does per level and step on average: ice, three steps of fire, or plasma. */
const spellDamage = (damage: number): number =>
  (damage + damage * SPELL.burning + damage * SPELL.plasma * HIT_AT_ONCE) / 3;

/** Something built, with its tile. */
type Placed = readonly [cell: number, item: Pick<Built, "kind" | "level">];

/** True when one of these rooms is close to a tile. */
const isNear = (all: readonly Placed[], room: Building, cell: number): boolean =>
  all.some(([at, { kind }]) => kind === room && reachBetween(at, cell) <= ROOM_REACH);

/** How long heroes stay on every tile of the way. */
function stays(state: DungeonState, way: readonly number[], all: readonly Placed[]): number[] {
  const time = way.map(() => 1);
  const add = (index: number, steps: number) => {
    if (index >= 0) time[index] = (time[index] ?? 0) + steps;
  };

  for (const [cell, item] of all) {
    const index = way.indexOf(cell);

    if (index < 0) continue;

    if (item.kind === "tar") add(index, item.level);

    if (item.kind === "trapdoor") {
      for (const i of range(index)) add(i, FALL * (1 + (item.level - 1) / 3));
    }

    const health =
      item.kind === "necromancer"
        ? SKELETON.health * (SKELETONS_MOST[item.level] ?? 0)
        : fullHealth(item, state.master);
    const care = isMinion(item.kind)
      ? (isNear(all, "kitchen", cell) ? CARE.kitchen : 1) *
        (isNear(all, "crypt", cell) ? CARE.crypt : 1)
      : 1;

    for (const [i, share] of QUEUE.entries()) {
      add(index - 1 - i, ((health * care) / HEALTH_PER_STEP) * share);
    }
  }

  return time;
}

/** Damage a dungeon does to heroes on their way, as far as it can be guessed without playing. */
function strengthOf(
  state: DungeonState,
  way: readonly number[],
  all: readonly Placed[],
  lines: (cell: number) => readonly number[],
): number {
  const time = stays(state, way, all);
  const within = (cell: number, reach: number) =>
    way.reduce((sum, at, i) => sum + (reachBetween(at, cell) <= reach ? (time[i] ?? 0) : 0), 0);
  let strength = 0;

  for (const [cell, { kind, level }] of all) {
    const training = isMinion(kind) && isNear(all, "arena", cell) ? ARENA_DAMAGE : 0;
    const tools = !isMinion(kind) && isNear(all, "workshop", cell) ? WORKSHOP_DAMAGE : 0;

    switch (kind) {
      case "spikes":
        strength += (FIGHTERS.spikes.damage * level + tools) * within(cell, 0) * HIT_AT_ONCE;
        break;
      case "ballista": {
        const line = new Set(lines(cell));
        const steps = way.reduce((sum, at, i) => sum + (line.has(at) ? (time[i] ?? 0) : 0), 0);
        strength += ((BALLISTA.damage * level + tools) / BALLISTA.every) * steps * HIT_AT_ONCE;
        break;
      }
      case "vent":
        // Its fire goes on while it rests.
        strength +=
          (((VENT.damage * level + tools) * VENT.burning) / VENT.rest) *
          within(cell, VENT.reach) *
          HIT_AT_ONCE;
        break;
      case "wizard":
        strength += spellDamage(FIGHTERS.wizard.damage + training) * level * within(cell, 2);
        break;
      case "bomber":
        strength += BLAST.damage * level * HIT_AT_ONCE * (isNear(all, "crypt", cell) ? 2 : 1);
        break;
      case "necromancer":
        strength += SKELETON.damage * (SKELETONS_MOST[level] ?? 0) * within(cell, 1);
        break;
      default:
        if (kind in FIGHTERS) {
          const { damage, reach } = FIGHTERS[kind as keyof typeof FIGHTERS];
          strength += ((damage + training) * level + tools) * within(cell, reach);
        }
    }
  }

  return strength;
}

/**
 * The affordable work that makes the whole dungeon stronger for its gold, as a good player would
 * choose it: it sees that rooms help, that minions hold heroes up in front of traps, and that a
 * ballista needs a straight way. It does not dig.
 */
export function mixedWork(state: DungeonState, without: readonly Building[]): WorkAction | null {
  const way = heroWay(state);
  const all = state.built.flatMap((item, cell): Placed[] => (item ? [[cell, item]] : []));
  const known = new Map<number, readonly number[]>();
  const lines = (cell: number) => {
    const line = known.get(cell) ?? linesFrom(state, cell).flat();
    known.set(cell, line);

    return line;
  };
  const now = strengthOf(state, way, all, lines);
  let best: WorkAction | null = null;
  let bestValue = 0;
  const consider = (action: WorkAction, after: readonly Placed[], price: number) => {
    const value = (strengthOf(state, way, after, lines) - now) / Math.max(1, price);

    if (value > bestValue) {
      best = action;
      bestValue = value;
    }
  };

  for (const cell of range(TILES)) {
    const item = state.built[cell];

    if (item) {
      const action = { type: "improve", cell } as const;

      if (item.level === MAX_LEVEL || obstacle(state, action)) continue;

      const after = all.map(
        (placed): Placed =>
          placed[0] === cell ? [cell, { ...item, level: item.level + 1 }] : placed,
      );
      consider(action, after, basePriceOf(state.master, item.kind));
      continue;
    }

    if (!way.some((at) => reachBetween(at, cell) <= ROOM_REACH)) continue;

    for (const kind of BUILDINGS) {
      if (IGNORED.includes(kind) || without.includes(kind)) continue;

      if (!isInRock(kind) && !way.includes(cell)) continue;

      const action = { type: "build", kind, cell } as const;

      if (obstacle(state, action)) continue;

      if (kind === "mine") {
        const isTime = state.beaten >= MINE.from && state.beaten <= MINE.to;

        if (isTime && !all.some(([, other]) => other.kind === "mine") && bestValue < MINE.value) {
          best = action;
          bestValue = MINE.value;
        }

        continue;
      }

      consider(action, [...all, [cell, { kind, level: 1 }]], priceOf(state, kind));
    }
  }

  return best;
}
