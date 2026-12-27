import {
  type Block,
  type Clue,
  ROOMS,
  SUSPECTS,
  truth,
  WEAPONS,
  type WhodunitPuzzle,
} from "./whodunit.utils";

/** The victim of every case. */
export const VICTIM = "Lord Ashby";

/** Names of the suspects, weapons and rooms of a case. */
export function namesOf({ suspects, weapons, rooms }: WhodunitPuzzle) {
  return {
    suspects: suspects.map((index) => SUSPECTS[index] ?? ""),
    weapons: weapons.map((index) => WEAPONS[index] ?? ""),
    rooms: rooms.map((index) => ROOMS[index] ?? ""),
  };
}

/** Names at the rows and columns of a part of the notes. */
export function headingsOf(
  puzzle: WhodunitPuzzle,
  block: Block,
): { rows: string[]; cols: string[] } {
  const { suspects, weapons, rooms } = namesOf(puzzle);

  return {
    rows: block === "weapon-room" ? weapons : suspects,
    cols: block === "suspect-weapon" ? weapons : rooms,
  };
}

/** A clue as a sentence. */
export function clueText(puzzle: WhodunitPuzzle, { kind, a, b, c = 0 }: Clue): string {
  const { suspects, weapons, rooms } = namesOf(puzzle);

  switch (kind) {
    case "in":
      return `${suspects[a]} was in the ${rooms[b]}.`;
    case "not-in":
      return `${suspects[a]} was not in the ${rooms[b]}.`;
    case "had":
      return `${suspects[a]} had the ${weapons[b]}.`;
    case "not-had":
      return `${suspects[a]} did not have the ${weapons[b]}.`;
    case "lay":
      return `The ${weapons[a]} was in the ${rooms[b]}.`;
    case "not-lay":
      return `The ${weapons[a]} was not in the ${rooms[b]}.`;
    case "either-room":
      return `${suspects[a]} was in the ${rooms[b]} or the ${rooms[c]}.`;
    case "either-weapon":
      return `${suspects[a]} had the ${weapons[b]} or the ${weapons[c]}.`;
  }
}

/** The solution as a sentence. */
export function truthText(puzzle: WhodunitPuzzle): string {
  const { suspects, weapons } = namesOf(puzzle);
  const { suspect, weapon } = truth(puzzle);

  return `It was ${suspects[suspect]} with the ${weapons[weapon]}`;
}
