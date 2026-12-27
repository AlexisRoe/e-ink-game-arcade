import { COMMANDS, type Command, LASER_REACH } from "./defender.constants";
import type { DefenderPuzzle, DefenderState, Foe } from "./defender.types";
import { apply, outcome, start } from "./defender.utils";
import { distance, wrap } from "./defender-world.utils";

/** What the pilot values; everything is measured in points. */
const VALUES = {
  ship: 6000,
  bomb: 700,
  person: 300,
  danger: 250,
  row: 30,
  col: 12,
} as const;

/** Commands the pilot considers; hyperspace is left to people in despair. */
const CHOICES = COMMANDS.filter((command) => command !== "jump");

/** How far the ship is from having an enemy in front of its laser. */
function effort({ ship }: DefenderState, foe: Foe): number {
  // The world is a ring: what is behind the ship is far ahead of it.
  const way = wrap(foe.x - ship.x);

  return (
    Math.abs(ship.y - foe.y) * VALUES.row +
    Math.max(0, way - LASER_REACH + 2) * VALUES.col -
    (foe.cargo === null ? 0 : VALUES.person)
  );
}

/** Worth of a position. */
function worth(state: DefenderState): number {
  const { ship, ships, bombs, points, people, foes, shots } = state;
  const isClose = (thing: { x: number; y: number }) =>
    Math.abs(distance(ship.x, thing.x)) <= 1 + ship.speed && Math.abs(ship.y - thing.y) <= 1;
  const dangers = [...foes, ...shots].filter(isClose).length;
  const nearest = foes.length > 0 ? Math.min(...foes.map((foe) => effort(state, foe))) : 0;

  return (
    ships * VALUES.ship +
    bombs * VALUES.bomb +
    people.length * VALUES.person +
    points -
    dangers * VALUES.danger -
    nearest
  );
}

/** Plays a round by always choosing the command that looks best one step later. */
export function autoPilot(puzzle: DefenderPuzzle): { actions: Command[]; end: DefenderState } {
  const actions: Command[] = [];
  let state = start(puzzle);

  while (!outcome(state)) {
    let best: { command: Command; next: DefenderState; value: number } | null = null;

    for (const command of CHOICES) {
      const next = apply(state, command);
      const value = next ? worth(next) : Number.NEGATIVE_INFINITY;

      if (next && (!best || value > best.value)) best = { command, next, value };
    }

    if (!best) break;

    actions.push(best.command);
    state = best.next;
  }

  return { actions, end: state };
}
