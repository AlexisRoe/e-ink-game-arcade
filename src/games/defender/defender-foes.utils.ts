import {
  type FoeKind,
  GROUND,
  LEVELS,
  PEOPLE_POINTS,
  SAFE_FALL,
  SHOTS,
  WORLD,
} from "./defender.constants";
import type { Draft, Foe, Person } from "./defender.types";
import { addPoints, distance, isInView, newId, roll, tell, wrap } from "./defender-world.utils";

/** Enemies that shoot. */
const SHOOTERS: readonly FoeKind[] = ["lander", "mutant", "baiter"];

/** Steps for one move of the slow enemies. */
const BOMBER_PACE = 2;
const POD_PACE = 3;

/** Row in which landers look for people, and columns from which they come down. */
const CRUISE_ROW = 3;
const DESCENT_COLS = 2;

/** A bomber lays a mine in one of so many steps, and changes its row as often. */
const BOMBER_WHIM = 9;

/** Lowest row in which bombers and pods fly. */
const LOWEST_DRIFT = GROUND - 2;

/** Highest and lowest row kept in the world. */
const clampRow = (y: number, lowest: number = GROUND): number => Math.max(0, Math.min(lowest, y));

/** Changes one person. */
export function changePerson(draft: Draft, id: number | null, change: Partial<Person>): void {
  draft.people = draft.people.map((person) =>
    person.id === id ? { ...person, ...change } : person,
  );
}

/** Next position of a lander: it looks for a person, takes it, and carries it to the top. */
function moveLander(draft: Draft, foe: Foe): Foe {
  if (foe.cargo !== null) {
    const y = foe.y - 1;

    if (y > 0) {
      changePerson(draft, foe.cargo, { x: foe.x, y });

      return { ...foe, y };
    }

    draft.people = draft.people.filter(({ id }) => id !== foe.cargo);
    tell(draft, "mutant");

    return { ...foe, y: 0, kind: "mutant", cargo: null };
  }

  const waiting = draft.people.filter(({ status }) => status === "ground");
  const goal = waiting.reduce<Person | undefined>(
    (best, person) =>
      best && Math.abs(distance(foe.x, best.x)) <= Math.abs(distance(foe.x, person.x))
        ? best
        : person,
    undefined,
  );

  if (!goal) return { ...foe, x: wrap(foe.x - 1) };

  const way = distance(foe.x, goal.x);

  if (way === 0 && foe.y === GROUND - 1) {
    changePerson(draft, goal.id, { status: "carried", y: foe.y });
    tell(draft, "taken");

    return { ...foe, cargo: goal.id };
  }

  const row = Math.abs(way) <= DESCENT_COLS ? GROUND - 1 : CRUISE_ROW;

  return { ...foe, x: wrap(foe.x + Math.sign(way)), y: foe.y + Math.sign(row - foe.y) };
}

/**
 * One step towards the ship. Once it is past the ship it only flies on to the left, so that
 * nothing ever attacks from behind; around the planet it comes back from the right.
 */
function hunt(draft: Draft, foe: Foe, cols: number, climbs: boolean): Foe {
  const { ship } = draft;
  const ahead = distance(ship.x, foe.x);

  if (ahead <= 0) return { ...foe, x: wrap(foe.x - 1) };

  const y = climbs ? foe.y + Math.sign(ship.y - foe.y) : foe.y;

  return { ...foe, x: wrap(foe.x - Math.min(cols, ahead)), y };
}

/** Next position of a bomber, which leaves mines behind. */
function moveBomber(draft: Draft, foe: Foe): Foe {
  const mines = draft.shots.filter(({ dx, dy }) => dx === 0 && dy === 0);

  if (roll(draft, BOMBER_WHIM) === 0 && mines.length < SHOTS.mostMines) {
    draft.shots.push({ id: newId(draft), x: foe.x, y: foe.y, dx: 0, dy: 0, life: SHOTS.mine });
  }

  const climb = roll(draft, BOMBER_WHIM) === 0 ? roll(draft, 3) - 1 : 0;

  return { ...foe, x: wrap(foe.x - 1), y: clampRow(foe.y + climb, LOWEST_DRIFT) };
}

/** Next position of an enemy. */
function moveFoe(draft: Draft, foe: Foe): Foe {
  const beat = draft.step + foe.id;
  const { pause, lander } = LEVELS[draft.level];

  switch (foe.kind) {
    case "lander":
      return beat % lander === 0 ? moveLander(draft, foe) : foe;
    case "bomber":
      return beat % BOMBER_PACE === 0 ? moveBomber(draft, foe) : foe;
    case "pod":
      return beat % POD_PACE === 0
        ? {
            ...foe,
            x: wrap(foe.x - 1),
            y: clampRow(foe.y + roll(draft, 3) - 1, LOWEST_DRIFT),
          }
        : foe;
    case "mutant":
      return roll(draft, pause) === 0 ? foe : hunt(draft, foe, 1, true);
    case "swarmer":
      return roll(draft, pause) === 0 ? foe : hunt(draft, foe, 1, roll(draft, 2) === 0);
    case "baiter":
      return hunt(draft, foe, 2, roll(draft, 2) === 0);
  }
}

/** Lets an enemy in front of the ship shoot at it, straight or diagonally. */
function shoot(draft: Draft, { kind, x, y }: Foe): void {
  const { ship, level } = draft;

  if (!SHOOTERS.includes(kind) || !isInView(ship.x, x) || distance(ship.x, x) <= 0) return;

  if (roll(draft, LEVELS[level].fire) !== 0) return;

  const cols = distance(x, ship.x);
  const rows = ship.y - y;
  const isFlat = Math.abs(rows) * 2 < Math.abs(cols);
  const isSteep = Math.abs(cols) * 2 < Math.abs(rows);

  draft.shots.push({
    id: newId(draft),
    x,
    y,
    dx: isSteep ? 0 : Math.sign(cols),
    dy: isFlat ? 0 : Math.sign(rows),
    life: SHOTS.flight,
  });
}

/** Moves the shots that are in the air, and forgets the old ones. */
export function moveShots(draft: Draft): void {
  draft.shots = draft.shots
    .map((shot) => ({
      ...shot,
      x: wrap(shot.x + shot.dx),
      y: shot.y + shot.dy,
      life: shot.life - 1,
    }))
    .filter(({ y, life }) => life > 0 && y >= 0 && y < WORLD.rows);
}

/** Moves all enemies; those in view may shoot. */
export function moveFoes(draft: Draft): void {
  for (const foe of [...draft.foes]) {
    const moved = moveFoe(draft, foe);
    draft.foes = draft.foes.map((other) => (other.id === foe.id ? moved : other));
    shoot(draft, moved);
  }
}

/** Without people the planet is lost, and every lander turns into a mutant. */
export function checkPlanet(draft: Draft): void {
  if (draft.people.length > 0 || !draft.foes.some(({ kind }) => kind === "lander")) return;

  draft.foes = draft.foes.map((foe) =>
    foe.kind === "lander" ? { ...foe, kind: "mutant", cargo: null } : foe,
  );
  tell(draft, "planet");
}

/** Lets people fall by one row. A short fall ends well, a deep one does not. */
export function dropPeople(draft: Draft): void {
  for (const person of draft.people.filter(({ status }) => status === "falling")) {
    const y = person.y + 1;
    const fallen = person.fallen + 1;

    if (y < GROUND) {
      changePerson(draft, person.id, { y, fallen });
    } else if (fallen <= SAFE_FALL) {
      changePerson(draft, person.id, { y: GROUND, fallen: 0, status: "ground" });
      addPoints(draft, PEOPLE_POINTS.landed);
      tell(draft, "landed");
    } else {
      draft.people = draft.people.filter(({ id }) => id !== person.id);
      tell(draft, "died");
    }
  }
}
