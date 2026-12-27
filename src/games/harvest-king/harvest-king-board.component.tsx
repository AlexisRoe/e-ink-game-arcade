import { memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import {
  FEAST_COST,
  type HarvestKingState,
  MASONS_PER_WALL,
  type Plan,
  type Report,
  reportOf,
  type Year,
} from "./harvest-king.utils";

/** Groups the player sends to work, in the order of their rows. */
const GROUPS = ["farmers", "guards", "masons"] as const;

/** Name of a group. */
type Group = (typeof GROUPS)[number];

/** Plan before the first year. */
const FIRST_PLAN: Plan = { farmers: 4, guards: 0, masons: 0, hasFeast: false };

/** The almanac: harvests and raids of all years that can be seen. */
const Almanac = memo(function Almanac({
  years,
  year,
  sight,
}: Pick<HarvestKingState, "years" | "year" | "sight">) {
  const cellsOf = (textOf: (one: Year) => string | number) =>
    years.map((one, index) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: a year is its position
      <td key={index} className={index === year ? "now" : index < year ? "past" : undefined}>
        {index < year + sight ? textOf(one) : "?"}
      </td>
    ));

  return (
    <table className="almanac">
      <tbody>
        <tr>
          <th scope="row">Year</th>
          {years.map((_, index) => (
            <th
              // biome-ignore lint/suspicious/noArrayIndexKey: a year is its position
              key={index}
              scope="col"
              className={index === year ? "now" : index < year ? "past" : undefined}
            >
              {index + 1}
            </th>
          ))}
        </tr>
        <tr>
          <th scope="row">Grain per farmer</th>
          {cellsOf(({ harvest }) => harvest)}
        </tr>
        <tr>
          <th scope="row">Raiders</th>
          {cellsOf(({ raid }) => raid || "–")}
        </tr>
      </tbody>
    </table>
  );
});

/** Props of {@link Row}. */
interface RowProps {
  /** Name of the group. */
  name: string;
  /** People in it. */
  count: number;
  /** What they do this year. */
  effect: string;
  /** Changes the number by −1 or 1; missing for the group that takes everybody else. */
  onChange?: (step: 1 | -1) => void;
  /** Somebody is left to be sent here. */
  canAdd?: boolean;
}

/** One group of people with its buttons. */
function Row({ name, count, effect, onChange, canAdd = false }: RowProps) {
  return (
    <div className="job">
      <b>{name}</b>
      {onChange ? (
        <button
          type="button"
          aria-label={`Fewer ${name.toLowerCase()}`}
          disabled={count === 0}
          onClick={() => onChange(-1)}
        >
          −
        </button>
      ) : (
        <i />
      )}
      <output>{count}</output>
      {onChange ? (
        <button
          type="button"
          aria-label={`More ${name.toLowerCase()}`}
          disabled={!canAdd}
          onClick={() => onChange(1)}
        >
          +
        </button>
      ) : (
        <i />
      )}
      <span>{effect}</span>
    </div>
  );
}

/** The plan of the year before, cut down to the people who are left. */
function fitting({ farmers, guards, masons, hasFeast }: Plan, people: number): Plan {
  const fewerFarmers = Math.min(farmers, people);
  const fewerGuards = Math.min(guards, people - fewerFarmers);

  return {
    farmers: fewerFarmers,
    guards: fewerGuards,
    masons: Math.min(masons, people - fewerFarmers - fewerGuards),
    hasFeast,
  };
}

/** People in words. */
const peopleText = (count: number): string => (count === 1 ? "1 person" : `${count} people`);

/** What the year will bring, line by line. */
function Forecast({
  state,
  report,
  raid,
}: {
  state: HarvestKingState;
  report: Report;
  raid: number;
}) {
  const { raided, starved, harvested, after } = report;
  const eaten = state.people - raided;
  const rest = state.grain + harvested - eaten;

  return (
    <ul className="forecast">
      {raid > 0 && (
        <li className={raided > 0 ? "bad" : undefined}>
          {raided > 0 ? `Raid: ${peopleText(raided)} lost` : "Raid: held off"}
        </li>
      )}
      <li>
        Grain: {state.grain} + {harvested} − {eaten} eaten = {rest < 0 ? `−${-rest}` : rest}
      </li>
      {starved > 0 && <li className="bad">Hunger: {peopleText(starved)} lost</li>}
      <li>Next year: {peopleText(after.people)}</li>
      <li>
        Cathedral: {after.work} of {state.target}
      </li>
    </ul>
  );
}

/** Almanac and jobs, and beside them what the year will bring. */
export function HarvestKingBoard({ state, over, onAction }: BoardProps<Plan, HarvestKingState>) {
  const { years, year, sight, people, walls } = state;
  const [plan, setPlan] = useState<Plan>(state.last ?? FIRST_PLAN);
  const now = years[year];
  const fitted = fitting(plan, people);
  const { farmers, guards, masons } = fitted;
  const builders = people - farmers - guards - masons;
  const plain = now && reportOf(state, now, { ...fitted, hasFeast: false });
  const canFeast = !!plain && plain.after.grain >= FEAST_COST;
  const hasFeast = fitted.hasFeast && canFeast;
  const report = now && reportOf(state, now, { ...fitted, hasFeast });
  const newWalls = Math.floor(masons / MASONS_PER_WALL);
  const change = (group: Group) => (step: 1 | -1) =>
    setPlan({ ...fitted, [group]: fitted[group] + step });

  return (
    <>
      <div className="board-area">
        {/* biome-ignore lint/a11y/useSemanticElements: the parts have names of their own */}
        <div className="kingdom" role="group" aria-label="Kingdom board">
          <Almanac years={years} year={year} sight={sight} />
          {now && !over && (
            <div className="jobs">
              <Row
                name="Farmers"
                count={farmers}
                effect={`bring ${farmers * now.harvest} grain`}
                onChange={change("farmers")}
                canAdd={builders > 0}
              />
              <Row
                name="Guards"
                count={guards}
                effect={
                  now.raid
                    ? `with ${walls + newWalls} walls against ${now.raid} raiders`
                    : "no raid this year"
                }
                onChange={change("guards")}
                canAdd={builders > 0}
              />
              <Row
                name="Masons"
                count={masons}
                effect={`${newWalls} new ${newWalls === 1 ? "wall" : "walls"} (${MASONS_PER_WALL} masons each)`}
                onChange={change("masons")}
                canAdd={builders > 0}
              />
              <Row name="Builders" count={builders} effect="everyone else, for the cathedral" />
            </div>
          )}
        </div>
      </div>
      <aside className="side reign">
        {report && now && !over ? (
          <>
            <p>
              <b>Forecast for year {year + 1}</b>
            </p>
            <Forecast state={state} report={report} raid={now.raid} />
            <button
              type="button"
              aria-pressed={hasFeast}
              disabled={!canFeast}
              onClick={() => setPlan({ ...fitted, hasFeast: !hasFeast })}
            >
              {hasFeast ? "Feast: yes" : "Feast: no"}
              <small>−{FEAST_COST} grain, +1 person</small>
            </button>
            <button
              type="button"
              className="end-year"
              onClick={() => onAction({ ...fitted, hasFeast })}
            >
              End the year
            </button>
          </>
        ) : (
          <p role="status">
            <b>The reign is over.</b>
          </p>
        )}
      </aside>
    </>
  );
}
