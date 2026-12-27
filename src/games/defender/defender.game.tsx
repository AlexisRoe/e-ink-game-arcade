import "./defender.css";
import { defineGame } from "@/arcade/game.types";
import { BOMBS, FOE_POINTS, type Level, SAFE_FALL, SHIPS, WAVES } from "./defender.constants";
import type { DefenderState } from "./defender.types";
import { apply, create, isAction, isPuzzle, outcome, start } from "./defender.utils";
import { DefenderBoard } from "./defender-board.component";

/** Says how the defence ended. */
function headline(state: DefenderState): string | null {
  const result = outcome(state);

  if (!result) return null;

  return result === "won" ? "The planet is safe!" : "Your last ship is lost";
}

/** Rules of Defender. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> fly over the planet, shoot the invaders and protect the people. A round has{" "}
        {WAVES} waves, or goes on until your last ship is lost.
      </p>
      <ul>
        <li>
          <b>Flying:</b> the ship always flies to the right, and enemies come towards you from
          there. Up and down change the row, the other arrows the speed. The world is round: what
          you have passed comes back from the right. The scanner shows all of it, with what you see
          in the frame.
        </li>
        <li>
          <b>Weapons:</b> the laser hits the first enemy in your row. A smart bomb destroys all
          enemies in view; you have {BOMBS}. Hyperspace takes you anywhere, but not always in one
          piece. Every 10,000 points bring a ship and a bomb.
        </li>
        <li>
          <b>Landers</b> ({FOE_POINTS.lander}) carry people away. At the top edge they become{" "}
          <b>mutants</b> ({FOE_POINTS.mutant}), which hunt you. If nobody is left, all of them do.
        </li>
        <li>
          Shoot a lander and its person falls. Up to {SAFE_FALL} rows are harmless. From higher up,
          fly there to catch the person, and set it down in the lowest row.
        </li>
        <li>
          <b>Bombers</b> ({FOE_POINTS.bomber}) leave mines. <b>Pods</b> ({FOE_POINTS.pod}) are full
          of <b>swarmers</b> ({FOE_POINTS.swarmer}). <b>Baiters</b> ({FOE_POINTS.baiter}) come when
          you take too long.
        </li>
        <li>
          In turns, time only passes when you do something. Slow and fast run by themselves from
          your first tap on, and stand still while the menu is open.
        </li>
      </ul>
      <p>
        You have {SHIPS} ships. With a keyboard: arrows, space to fire, B for a bomb, H for
        hyperspace.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "level",
      legend: "Difficulty",
      choices: [
        { value: "easy", label: "Easy" },
        { value: "normal", label: "Normal" },
        { value: "hard", label: "Hard" },
      ],
      initial: "easy",
    },
    {
      id: "pace",
      legend: "Pace",
      choices: [
        { value: "turns", label: "In turns" },
        { value: "slow", label: "Slow" },
        { value: "fast", label: "Fast" },
      ],
      initial: "slow",
    },
    {
      id: "length",
      legend: "Length",
      choices: [
        { value: "waves", label: `${WAVES} waves` },
        { value: "endless", label: "Endless" },
      ],
      initial: "waves",
    },
  ],
  create: ({ level, length }, randomInt) => create(level as Level, length === "endless", randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  headline,
  score: ({ points }) => points,
  moves: ({ commands }) => commands,
  figures: (state) => [
    {
      label: "Wave",
      value: state.isEndless ? state.wave + 1 : `${Math.min(state.wave + 1, WAVES)} of ${WAVES}`,
    },
    // The result already shows them as the score.
    ...(outcome(state) ? [] : [{ label: "Points", value: state.points }]),
    { label: "Ships", value: state.ships },
    { label: "People", value: state.people.length },
  ],
  Board: DefenderBoard,
  Rules,
});
