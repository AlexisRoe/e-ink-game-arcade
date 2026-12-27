import "./harvest-king.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  FEAST_COST,
  type HarvestKingState,
  isPlan,
  isPuzzle,
  type Level,
  MASONS_PER_WALL,
  outcome,
  SIGHTS,
  start,
  YEARS,
} from "./harvest-king.utils";
import { HarvestKingBoard } from "./harvest-king-board.component";
import { create } from "./harvest-king-create.utils";

/** Says how the reign ended. */
function headline(state: HarvestKingState): string | null {
  const result = outcome(state);

  if (!result) return null;

  if (result === "won") return "The cathedral is finished!";

  return state.people === 0 ? "Nobody is left" : "The cathedral is not finished";
}

/** Rules of Harvest King. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> finish the cathedral within {YEARS} years. Every builder adds 1 to it per year.
      </p>
      <ul>
        <li>
          Each year, decide who works as farmer, guard or mason. <b>Everybody else builds.</b>
        </li>
        <li>
          <b>Food:</b> the almanac shows how much grain a farmer brings in each year. Everyone eats
          1 grain per year. For each one missing, a person is lost.
        </li>
        <li>
          <b>Raids:</b> each guard and each wall keeps one raider out. For every other raider a
          person is lost. {MASONS_PER_WALL} masons build a wall in one year, and it stays for good.
        </li>
        <li>
          <b>Feasts:</b> once a year, {FEAST_COST} grain bring one more person into the kingdom.
        </li>
        <li>
          In a year, walls are finished first, then come the raid, the meal and the feast. The
          forecast shows exactly what will happen; there is no luck.
        </li>
        <li>If the time is not enough, you can go back and change the plan.</li>
      </ul>
      <h3>A hint</h3>
      <p>
        Farm a lot when the harvest is good and fill the barn, so that everybody can build in the
        bad years. Feasts pay off early in the reign.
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
      id: "sight",
      legend: "Almanac",
      choices: SIGHTS.map((sight) => ({
        value: String(sight),
        label: sight === YEARS ? "All years" : `${sight} years ahead`,
      })),
      initial: String(YEARS),
    },
  ],
  create: ({ level, sight }, randomInt) => create(level as Level, Number(sight), randomInt),
  isPuzzle,
  isAction: isPlan,
  start,
  apply,
  outcome,
  headline,
  canUndo: () => true,
  // Goes back one year; undo goes further back from there.
  retryActions: (actions) => actions.slice(0, -1),
  moves: ({ year }) => year,
  figures: ({ year, people, grain, walls, work, target }) => [
    { label: "Year", value: `${Math.min(year + 1, YEARS)} of ${YEARS}` },
    { label: "People", value: people },
    { label: "Grain", value: grain },
    { label: "Walls", value: walls },
    { label: "Cathedral", value: `${work} of ${target}` },
  ],
  Board: HarvestKingBoard,
  Rules,
});
