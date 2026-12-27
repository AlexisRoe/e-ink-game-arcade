import type { Outcome } from "@/arcade/game.types";
import { isIndexList, isInt, isObject, isOneOf } from "@/storage/guards.utils";
import { range, withItem } from "@/utils/grid.utils";
import { type RandomInt, shuffle } from "@/utils/random.utils";

/** Everybody who can be a suspect. */
export const SUSPECTS = [
  "Miss Reed",
  "Dr Finch",
  "Lady Vane",
  "Mr Cole",
  "Mrs Pike",
  "Col. Brand",
  "Prof. Hale",
  "Father Moss",
] as const;

/** Every possible weapon. */
export const WEAPONS = [
  "dagger",
  "rope",
  "poison",
  "pistol",
  "poker",
  "vase",
  "axe",
  "scarf",
] as const;

/** Every room of the manor. */
export const ROOMS = [
  "library",
  "kitchen",
  "cellar",
  "garden",
  "attic",
  "study",
  "chapel",
  "stable",
] as const;

/** Size of each list of names. */
const POOL = SUSPECTS.length;

/** Numbers of suspects, as offered in the options. */
export const SIZES = [3, 4, 5] as const;

/** Most clues that name a place or weapon directly; more would leave nothing to think about. */
const MAX_DIRECT = 1;

/** Most clues of a case, so that all of them fit on the screen. */
const MAX_CLUES = 12;

/**
 * One clue about suspect, room or weapon number `a`, `b` and `c` of this case:
 * - `in`, `not-in`: suspect a, room b
 * - `had`, `not-had`: suspect a, weapon b
 * - `lay`, `not-lay`: weapon a, room b
 * - `either-room`, `either-weapon`: suspect a, one of b and c
 */
export interface Clue {
  /** What it says. */
  readonly kind:
    | "in"
    | "not-in"
    | "had"
    | "not-had"
    | "lay"
    | "not-lay"
    | "either-room"
    | "either-weapon";
  /** First number. */
  readonly a: number;
  /** Second number. */
  readonly b: number;
  /** Third number, for the clues with a choice. */
  readonly c?: number;
}

/** Every kind of clue. */
const CLUE_KINDS: readonly Clue["kind"][] = [
  "in",
  "not-in",
  "had",
  "not-had",
  "lay",
  "not-lay",
  "either-room",
  "either-weapon",
];

/** Clues that give a connection away. */
const DIRECT_KINDS: readonly Clue["kind"][] = ["in", "had", "lay"];

/** A case. Suspects, weapons and rooms are numbers of the lists above. */
export interface WhodunitPuzzle {
  /** The suspects. */
  readonly suspects: readonly number[];
  /** The weapons. */
  readonly weapons: readonly number[];
  /** The rooms. */
  readonly rooms: readonly number[];
  /** Weapon each suspect had. */
  readonly weaponOf: readonly number[];
  /** Room each suspect was in. */
  readonly roomOf: readonly number[];
  /** Room of the murder. Whoever was there did it. */
  readonly scene: number;
  /** What is known. */
  readonly clues: readonly Clue[];
}

/** The three parts of the notes: suspect and room, suspect and weapon, weapon and room. */
export const BLOCKS = ["suspect-room", "suspect-weapon", "weapon-room"] as const;

/** Part of the notes. */
export type Block = (typeof BLOCKS)[number];

/** A note of the player. */
export type Note = "no" | "yes" | null;

/** Writes a note, strikes a clue out or back in, or accuses somebody. */
export type WhodunitAction =
  | {
      readonly type: "note";
      readonly block: Block;
      readonly row: number;
      readonly col: number;
      readonly note: Note;
    }
  | { readonly type: "strike"; readonly clue: number }
  | { readonly type: "accuse"; readonly suspect: number; readonly weapon: number };

/** Position of a round. */
export interface WhodunitState extends WhodunitPuzzle {
  /** Notes per part, row by row. */
  readonly notes: Readonly<Record<Block, readonly Note[]>>;
  /** Clues that are struck out. */
  readonly struck: readonly number[];
  /** The accusation, or null. */
  readonly accused: { readonly suspect: number; readonly weapon: number } | null;
  /** Notes written. */
  readonly moves: number;
}

/** True when the clue allows that `suspect` was in `room` with `weapon`. */
function allows({ kind, a, b, c }: Clue, suspect: number, room: number, weapon: number): boolean {
  switch (kind) {
    case "in":
      return (suspect === a) === (room === b);
    case "not-in":
      return suspect !== a || room !== b;
    case "had":
      return (suspect === a) === (weapon === b);
    case "not-had":
      return suspect !== a || weapon !== b;
    case "lay":
      return (weapon === a) === (room === b);
    case "not-lay":
      return weapon !== a || room !== b;
    case "either-room":
      return suspect !== a || room === b || room === c;
    case "either-weapon":
      return suspect !== a || weapon === b || weapon === c;
  }
}

/** One possible connection of a suspect, a room and a weapon. */
type Triple = readonly [suspect: number, room: number, weapon: number];

/**
 * Solves a case the way people do with a grid: cross out what the clues exclude, and when
 * only one box of a row or column is left, it is right and excludes others. Returns the
 * connections, or null when that leaves something open, so guessing would be needed.
 */
export function solve(size: number, clues: readonly Clue[]): readonly Triple[] | null {
  let possible: Triple[] = range(size)
    .flatMap((suspect) =>
      range(size).flatMap((room) => range(size).map((weapon): Triple => [suspect, room, weapon])),
    )
    .filter((triple) => clues.every((clue) => allows(clue, ...triple)));
  let before = 0;

  while (possible.length !== before) {
    before = possible.length;

    for (const [one, two] of [
      [0, 1],
      [1, 0],
      [0, 2],
      [2, 0],
      [1, 2],
      [2, 1],
    ] as const) {
      for (const value of range(size)) {
        const partners = new Set(
          possible.filter((triple) => triple[one] === value).map((triple) => triple[two]),
        );
        const [partner] = partners;

        if (partners.size !== 1) continue;

        possible = possible.filter((t) => (t[one] === value) === (t[two] === partner));
      }
    }
  }

  return possible.length === size ? possible : null;
}

/** Every true clue of a case. */
function allClues(roomOf: readonly number[], weaponOf: readonly number[]): Clue[] {
  const numbers = range(roomOf.length);

  return numbers.flatMap((suspect) => {
    const room = roomOf[suspect] as number;
    const weapon = weaponOf[suspect] as number;
    const others = (own: number) => numbers.filter((other) => other !== own);

    return [
      { kind: "in", a: suspect, b: room },
      { kind: "had", a: suspect, b: weapon },
      { kind: "lay", a: weapon, b: room },
      ...others(room).flatMap((other): Clue[] => [
        { kind: "not-in", a: suspect, b: other },
        { kind: "not-lay", a: weapon, b: other },
        // In the order of the lists, so the order does not tell which one is true.
        { kind: "either-room", a: suspect, b: Math.min(room, other), c: Math.max(room, other) },
      ]),
      ...others(weapon).flatMap((other): Clue[] => [
        { kind: "not-had", a: suspect, b: other },
        {
          kind: "either-weapon",
          a: suspect,
          b: Math.min(weapon, other),
          c: Math.max(weapon, other),
        },
      ]),
    ] satisfies Clue[];
  });
}

/** A true and complete list of clues without one that is not needed. */
function createClues(
  roomOf: readonly number[],
  weaponOf: readonly number[],
  randomInt: RandomInt,
): Clue[] {
  const candidates = shuffle(allClues(roomOf, weaponOf), randomInt);
  const isDirect = ({ kind }: Clue) => DIRECT_KINDS.includes(kind);
  let clues = [
    ...candidates.filter(isDirect).slice(0, MAX_DIRECT),
    ...candidates.filter((clue) => !isDirect(clue)),
  ];

  for (const clue of shuffle(clues, randomInt)) {
    const rest = clues.filter((other) => other !== clue);

    if (solve(roomOf.length, rest)) clues = rest;
  }

  return shuffle(clues, randomInt);
}

/** Makes a case whose clues are all needed and lead to the culprit without guessing. */
export function create(size: number, randomInt: RandomInt): WhodunitPuzzle {
  const pick = () =>
    shuffle(range(POOL), randomInt)
      .slice(0, size)
      .toSorted((a, b) => a - b);
  const roomOf = shuffle(range(size), randomInt);
  const weaponOf = shuffle(range(size), randomInt);
  let clues = createClues(roomOf, weaponOf, randomInt);

  while (clues.length > MAX_CLUES) clues = createClues(roomOf, weaponOf, randomInt);

  return {
    suspects: pick(),
    weapons: pick(),
    rooms: pick(),
    roomOf,
    weaponOf,
    scene: randomInt(size),
    clues,
  };
}

/** The culprit and the weapon. */
export function truth({ roomOf, weaponOf, scene }: WhodunitPuzzle) {
  const suspect = roomOf.indexOf(scene);

  return { suspect, weapon: weaponOf[suspect] as number };
}

/** True for a well-formed clue of a case with `size` suspects. */
function isClue(value: unknown, size: number): value is Clue {
  return (
    isObject(value) &&
    isOneOf(value.kind, CLUE_KINDS) &&
    isInt(value.a, 0, size - 1) &&
    isInt(value.b, 0, size - 1) &&
    (value.kind.startsWith("either") ? isInt(value.c, 0, size - 1) : value.c === undefined)
  );
}

/** True for a stored case whose clues lead to its solution. */
export function isPuzzle(value: unknown): value is WhodunitPuzzle {
  if (!isObject(value) || !Array.isArray(value.suspects) || !Array.isArray(value.clues)) {
    return false;
  }

  const size = value.suspects.length;
  const { suspects, weapons, rooms, roomOf, weaponOf, scene, clues } = value;

  if (
    !isOneOf(size, SIZES) ||
    ![suspects, weapons, rooms].every((list) => isIndexList(list, POOL) && list.length === size) ||
    !isIndexList(roomOf, size) ||
    !isIndexList(weaponOf, size) ||
    roomOf.length !== size ||
    weaponOf.length !== size ||
    !isInt(scene, 0, size - 1) ||
    !clues.every((clue) => isClue(clue, size))
  ) {
    return false;
  }

  return (
    solve(size, clues)?.every(
      ([suspect, room, weapon]) => roomOf[suspect] === room && weaponOf[suspect] === weapon,
    ) ?? false
  );
}

/** True for a well-formed action. */
export function isAction(value: unknown): value is WhodunitAction {
  if (!isObject(value)) return false;

  const isNumber = (item: unknown) => isInt(item, 0, Number.MAX_SAFE_INTEGER);

  switch (value.type) {
    case "note":
      return (
        isOneOf(value.block, BLOCKS) &&
        isNumber(value.row) &&
        isNumber(value.col) &&
        isOneOf(value.note, ["no", "yes", null])
      );
    case "strike":
      return isNumber(value.clue);
    case "accuse":
      return isNumber(value.suspect) && isNumber(value.weapon);
    default:
      return false;
  }
}

/** Case with empty notes. */
export function start(puzzle: WhodunitPuzzle): WhodunitState {
  const empty = range(puzzle.suspects.length ** 2).map(() => null);

  return {
    ...puzzle,
    notes: { "suspect-room": empty, "suspect-weapon": empty, "weapon-room": empty },
    struck: [],
    accused: null,
    moves: 0,
  };
}

/** Decided by the accusation: the culprit and the weapon must be right. */
export function outcome(state: WhodunitState): Outcome | null {
  if (!state.accused) return null;

  const { suspect, weapon } = truth(state);

  return state.accused.suspect === suspect && state.accused.weapon === weapon ? "won" : "lost";
}

/** Changes the notes, or ends the round with an accusation. */
export function apply(state: WhodunitState, action: WhodunitAction): WhodunitState | null {
  const size = state.suspects.length;

  if (state.accused) return null;

  switch (action.type) {
    case "note": {
      const { block, row, col, note } = action;
      const index = row * size + col;

      if (row >= size || col >= size || state.notes[block][index] === note) return null;

      return {
        ...state,
        notes: { ...state.notes, [block]: withItem(state.notes[block], index, note) },
        moves: state.moves + 1,
      };
    }
    case "strike": {
      const { clue } = action;

      if (clue >= state.clues.length) return null;

      return {
        ...state,
        struck: state.struck.includes(clue)
          ? state.struck.filter((other) => other !== clue)
          : [...state.struck, clue],
        moves: state.moves + 1,
      };
    }
    case "accuse": {
      const { suspect, weapon } = action;

      return suspect < size && weapon < size
        ? { ...state, accused: { suspect, weapon }, moves: state.moves + 1 }
        : null;
    }
  }
}

/** What a box shows: its own note, or a cross because another box in its row or column is right. */
export function shownNote(
  notes: readonly Note[],
  size: number,
  row: number,
  col: number,
): Note | "implied" {
  const own = notes[row * size + col] ?? null;

  if (own) return own;

  return range(size).some((i) => notes[row * size + i] === "yes" || notes[i * size + col] === "yes")
    ? "implied"
    : null;
}
