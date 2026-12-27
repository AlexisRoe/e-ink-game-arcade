import { EXTRA_SHIP_POINTS, type FoeKind, VIEW, WORLD } from "./defender.constants";
import type { Draft, News, Thing } from "./defender.types";

/** Constants of the random number generator (mulberry32). */
const MULBERRY = { step: 0x6d2b79f5, range: 2 ** 32 } as const;

/** News in order of importance; only the most important one of a step is told. */
const NEWS_ORDER: readonly News[] = [
  "wave",
  "crash",
  "planet",
  "mutant",
  "died",
  "taken",
  "caught",
  "home",
  "landed",
];

/** Column on the ring. */
export const wrap = (x: number): number => ((x % WORLD.cols) + WORLD.cols) % WORLD.cols;

/** Shortest way from column `from` to column `to`; negative to the left. */
export function distance(from: number, to: number): number {
  const right = wrap(to - from);

  return right > WORLD.cols / 2 ? right - WORLD.cols : right;
}

/** True when a column is on screen. */
export function isInView(shipX: number, x: number): boolean {
  const ahead = distance(shipX, x);

  return ahead >= -VIEW.behind && ahead <= VIEW.ahead;
}

/** Next random integer in [0, limit). It only depends on the state, so a replay never differs. */
export function roll(draft: Draft, limit: number): number {
  draft.random = (draft.random + MULBERRY.step) | 0;
  let t = Math.imul(draft.random ^ (draft.random >>> 15), 1 | draft.random);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

  return Math.floor((((t ^ (t >>> 14)) >>> 0) / MULBERRY.range) * limit);
}

/** Number for a new thing. */
export function newId(draft: Draft): number {
  draft.nextId += 1;

  return draft.nextId;
}

/** Tells what happened, unless something more important did. */
export function tell(draft: Draft, news: News): void {
  if (!draft.news || NEWS_ORDER.indexOf(news) < NEWS_ORDER.indexOf(draft.news)) draft.news = news;
}

/** Adds points, and a ship and a bomb whenever enough are reached. */
export function addPoints(draft: Draft, points: number): void {
  const before = Math.floor(draft.points / EXTRA_SHIP_POINTS);
  draft.points += points;
  const extra = Math.floor(draft.points / EXTRA_SHIP_POINTS) - before;
  draft.ships += extra;
  draft.bombs += extra;
}

/** Marks a place where something blew up. */
export function blast(draft: Draft, { x, y }: Pick<Thing, "x" | "y">): void {
  draft.blasts.push({ id: newId(draft), x, y });
}

/** Lets an enemy appear. */
export function addFoe(draft: Draft, kind: FoeKind, x: number, y: number): void {
  draft.foes.push({ id: newId(draft), kind, x: wrap(x), y, cargo: null });
}

/** Lets an enemy appear out of view. The world is a ring, so it always comes in from the right. */
export function addFoeFarAway(draft: Draft, kind: FoeKind): void {
  const hidden = WORLD.cols - VIEW.behind - VIEW.ahead - 2;
  const x = draft.ship.x + VIEW.ahead + 1 + roll(draft, hidden);
  addFoe(draft, kind, x, roll(draft, 3));
}
