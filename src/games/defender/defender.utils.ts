import type { Outcome } from "@/arcade/game.types";
import { isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { range } from "@/utils/grid.utils";
import type { RandomInt } from "@/utils/random.utils";
import {
  BAITERS,
  BOMBS,
  COMMANDS,
  type Command,
  FLEETS,
  FOE_POINTS,
  type FoeKind,
  GROUND,
  GROUP,
  JUMP_RISK,
  LASER_REACH,
  LEVELS,
  type Level,
  MAX_STEPS,
  PEOPLE,
  PEOPLE_POINTS,
  SHIELD_STEPS,
  SHIPS,
  SPEED,
  SWARM,
  WAVES,
  WORLD,
} from "./defender.constants";
import type { DefenderPuzzle, DefenderState, Draft, Foe } from "./defender.types";
import { changePerson, checkPlanet, dropPeople, moveFoes, moveShots } from "./defender-foes.utils";
import {
  addFoe,
  addFoeFarAway,
  addPoints,
  blast,
  distance,
  isInView,
  newId,
  roll,
  tell,
  wrap,
} from "./defender-world.utils";

/** Number of different seeds. */
const SEEDS = 2 ** 31;

/** Height of the highest mountain in rows. */
const HIGHEST_HILL = 3;

/** Row in which the ship starts. */
const START_ROW = 4;

/** A ring of mountains; the height changes by at most one row per column. */
export function create(level: Level, isEndless: boolean, randomInt: RandomInt): DefenderPuzzle {
  const hills: number[] = [];
  let height = 0;

  for (const x of range(WORLD.cols)) {
    const highest = Math.min(HIGHEST_HILL, WORLD.cols - 1 - x);
    height = Math.max(0, Math.min(highest, height + randomInt(3) - 1));
    hills.push(height);
  }

  return { level, isEndless, seed: randomInt(SEEDS), hills };
}

/** True for a stored world. */
export function isPuzzle(value: unknown): value is DefenderPuzzle {
  return (
    isObject(value) &&
    isOneOf(value.level, Object.keys(LEVELS)) &&
    typeof value.isEndless === "boolean" &&
    isInt(value.seed, 0, SEEDS - 1) &&
    Array.isArray(value.hills) &&
    value.hills.length === WORLD.cols &&
    value.hills.every((height) => isInt(height, 0, HIGHEST_HILL))
  );
}

/** True for a known command. */
export const isAction = (value: unknown): value is Command => isOneOf(value, COMMANDS);

/** People spread over the planet. */
function settle(draft: Draft): void {
  const width = WORLD.cols / PEOPLE;

  for (const i of range(PEOPLE)) {
    const x = i * width + roll(draft, width);
    draft.people.push({ id: newId(draft), x, y: GROUND, status: "ground", fallen: 0 });
  }
}

/** Sends the first group of a wave; the others are kept in reserve. */
function startWave(draft: Draft): void {
  const fleet = FLEETS[Math.min(draft.wave, FLEETS.length - 1)] ?? [];
  const extra = new Array<FoeKind>(Math.max(0, draft.wave - FLEETS.length + 1)).fill("lander");
  draft.reserve = [
    ...fleet.flatMap(([kind, count]) => new Array<FoeKind>(count).fill(kind)),
    ...extra,
  ];
  draft.waveStep = 0;
  draft.shots = [];
  sendGroup(draft);
}

/** Lets the next enemies out of the reserve appear. */
function sendGroup(draft: Draft): void {
  for (const _ of range(Math.min(GROUP.size, draft.reserve.length))) {
    const [kind] = draft.reserve.splice(roll(draft, draft.reserve.length), 1);

    if (kind) addFoeFarAway(draft, kind);
  }
}

/** A writable copy; things in the lists are always replaced, never changed. */
const draftOf = (state: DefenderState): Draft => ({
  ...state,
  reserve: [...state.reserve],
  foes: [...state.foes],
  people: [...state.people],
  shots: [...state.shots],
  blasts: [],
  beam: null,
  news: null,
});

/** The ship over the planet, and the first enemies of the first wave. */
export function start(puzzle: DefenderPuzzle): DefenderState {
  const draft = draftOf({
    ...puzzle,
    random: puzzle.seed,
    nextId: 0,
    step: 0,
    commands: 0,
    wave: 0,
    waveStep: 0,
    reserve: [],
    ship: { x: 0, y: START_ROW, speed: SPEED.min, shield: 0 },
    ships: SHIPS,
    bombs: BOMBS,
    points: 0,
    foes: [],
    people: [],
    shots: [],
    beam: null,
    blasts: [],
    news: null,
  });
  settle(draft);
  startWave(draft);

  return draft;
}

/** Lost without ships, won after the last wave. An endless round ends when it cannot be stored. */
export function outcome({ ships, wave, isEndless, step }: DefenderState): Outcome | null {
  if (ships <= 0) return "lost";

  return (isEndless ? step >= MAX_STEPS : wave >= WAVES) ? "won" : null;
}

/** Removes an enemy. A person it carried falls, and a pod shot open sets its swarmers free. */
function destroy(draft: Draft, foe: Foe, bursts: boolean): void {
  draft.foes = draft.foes.filter(({ id }) => id !== foe.id);
  blast(draft, foe);

  if (foe.cargo !== null) changePerson(draft, foe.cargo, { status: "falling", fallen: 0 });

  if (foe.kind !== "pod" || !bursts) return;

  for (const i of range(SWARM)) {
    addFoe(draft, "swarmer", foe.x + i - 1, Math.max(0, Math.min(GROUND, foe.y + 1 - i)));
  }
}

/** Fires the laser at the first enemy in the row. */
function fire(draft: Draft): void {
  const { x, y } = draft.ship;
  const ahead = (foe: Foe) => distance(x, foe.x);
  const [target] = draft.foes
    .filter((foe) => foe.y === y && ahead(foe) > 0 && ahead(foe) <= LASER_REACH)
    .sort((a, b) => ahead(a) - ahead(b));
  draft.beam = { x, y, length: target ? ahead(target) : LASER_REACH };

  if (!target) return;

  addPoints(draft, FOE_POINTS[target.kind]);
  destroy(draft, target, true);
}

/** Destroys every enemy and every shot in view. */
function dropBomb(draft: Draft): void {
  draft.bombs -= 1;

  for (const foe of draft.foes.filter(({ x }) => isInView(draft.ship.x, x))) {
    addPoints(draft, FOE_POINTS[foe.kind]);
    destroy(draft, foe, false);
  }

  draft.shots = draft.shots.filter(({ x }) => !isInView(draft.ship.x, x));
}

/** Loses a ship; the next one starts in the same place behind a shield. */
function crash(draft: Draft): void {
  blast(draft, draft.ship);
  draft.ships -= 1;
  draft.shots = [];
  draft.ship = { ...draft.ship, speed: SPEED.min, shield: SHIELD_STEPS };
  tell(draft, "crash");

  for (const { id, status } of draft.people) {
    if (status === "aboard") changePerson(draft, id, { status: "falling", fallen: 0 });
  }
}

/** Checks the place of the ship: enemies, shots and mines harm it, falling people come aboard. */
function meet(draft: Draft): void {
  const { x, y, shield } = draft.ship;
  const isHere = (thing: { x: number; y: number }) => thing.x === x && thing.y === y;

  for (const person of draft.people.filter((one) => one.status === "falling" && isHere(one))) {
    changePerson(draft, person.id, { status: "aboard", fallen: 0 });
    addPoints(draft, PEOPLE_POINTS.caught);
    tell(draft, "caught");
  }

  if (shield > 0) return;

  const foe = draft.foes.find(isHere);

  if (foe) destroy(draft, foe, false);

  if (foe || draft.shots.some(isHere)) crash(draft);
}

/** Carries out what the player does. */
function obey(draft: Draft, command: Command): void {
  const { ship } = draft;

  switch (command) {
    case "up":
      draft.ship = { ...ship, y: Math.max(0, ship.y - 1) };
      break;
    case "down":
      draft.ship = { ...ship, y: Math.min(GROUND, ship.y + 1) };
      break;
    case "slower":
      draft.ship = { ...ship, speed: Math.max(SPEED.min, ship.speed - 1) };
      break;
    case "faster":
      draft.ship = { ...ship, speed: Math.min(SPEED.max, ship.speed + 1) };
      break;
    case "fire":
      fire(draft);
      break;
    case "bomb":
      dropBomb(draft);
      break;
    case "jump":
      draft.ship = { ...ship, x: roll(draft, WORLD.cols), speed: SPEED.min };

      if (roll(draft, JUMP_RISK) === 0) crash(draft);

      break;
    case "wait":
      break;
  }
}

/** Moves the ship column by column, so that it cannot fly through anything. */
function glide(draft: Draft): void {
  const { ships } = draft;
  meet(draft);

  for (const _ of range(draft.ship.speed)) {
    // A crash ends the flight of this step.
    if (draft.ships < ships) break;

    draft.ship = { ...draft.ship, x: wrap(draft.ship.x + 1) };
    meet(draft);
  }

  if (draft.ship.y !== GROUND) return;

  for (const { id } of draft.people.filter(({ status }) => status === "aboard")) {
    changePerson(draft, id, { status: "ground", x: draft.ship.x, y: GROUND });
    addPoints(draft, PEOPLE_POINTS.broughtHome);
    tell(draft, "home");
  }
}

/** Sends more enemies, or ends the wave when none is left. */
function runWave(draft: Draft): void {
  draft.waveStep += 1;
  const { waveStep } = draft;
  const baiters = draft.foes.filter(({ kind }) => kind === "baiter").length;

  if (draft.foes.length === baiters && draft.reserve.length === 0) {
    draft.wave += 1;
    draft.foes = [];
    addPoints(
      draft,
      draft.people.length * PEOPLE_POINTS.perWave * Math.min(draft.wave, FLEETS.length),
    );
    tell(draft, "wave");

    if (outcome(draft)) return;

    if (draft.wave % WAVES === 0) {
      draft.people = draft.people.filter(({ status }) => status === "aboard");
      settle(draft);
    }

    startWave(draft);
  } else if (draft.reserve.length > 0 && (waveStep % GROUP.steps === 0 || !draft.foes.length)) {
    sendGroup(draft);
  } else if (
    waveStep >= BAITERS.from &&
    (waveStep - BAITERS.from) % BAITERS.every === 0 &&
    baiters < BAITERS.most
  ) {
    addFoeFarAway(draft, "baiter");
  }
}

/** Plays one step: the player acts, the ship glides, then everything else moves. */
export function apply(state: DefenderState, command: Command): DefenderState | null {
  if (outcome(state) || (command === "bomb" && state.bombs === 0)) return null;

  const draft = draftOf(state);
  draft.step += 1;
  draft.commands += Number(command !== "wait");
  draft.ship = { ...draft.ship, shield: Math.max(0, draft.ship.shield - 1) };
  obey(draft, command);
  glide(draft);

  if (outcome(draft)) return draft;

  moveFoes(draft);
  moveShots(draft);
  dropPeople(draft);
  meet(draft);

  if (outcome(draft)) return draft;

  checkPlanet(draft);
  runWave(draft);

  return draft;
}
