import {
  coverage,
  ENEMIES,
  healthOf,
  MAX_LEVEL,
  type SiegeAction,
  type SiegeState,
  TOWER_KINDS,
  TOWERS,
  WAVES,
} from "./siege.utils";
import { ENEMY_NAMES, TOWER_NAMES } from "./siege-names.constants";
import { Picture } from "./siege-pictures.component";

/** Props of the parts of the panel. */
interface PanelProps {
  /** Position to show. */
  state: SiegeState;
  /** Chosen tile, or null. */
  selected: number | null;
  /** Plays an action. */
  onAction: (action: SiegeAction) => void;
}

/** The enemies of the next wave with their health. */
function NextWave({ state: { wave, level } }: Pick<PanelProps, "state">) {
  return (
    <div>
      <b>Next wave</b>
      <ul className="wave">
        {(WAVES[wave] ?? []).map(([kind, count]) => (
          <li key={kind}>
            <Picture name={kind} />
            <span>
              {count} × {ENEMY_NAMES[kind]}
              <small>
                health {healthOf(kind, level)}
                {ENEMIES[kind].speed > 1 && ", fast"}
                {ENEMIES[kind].speed < 1 && ", slow"}
              </small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What can be done with the chosen tile. */
function Workshop({ state, selected, onAction }: PanelProps) {
  const { gold, road, towers } = state;

  if (selected === null) return <p>Tap a free tile to build, or a tower to improve it.</p>;

  const tower = towers[selected];

  if (!tower) {
    return (
      <div className="tools">
        {TOWER_KINDS.map((kind) => {
          const { cost, damage, reach, hitsAll } = TOWERS[kind];

          return (
            <button
              key={kind}
              type="button"
              disabled={cost > gold}
              onClick={() => onAction({ type: "build", cell: selected, kind })}
            >
              {TOWER_NAMES[kind]}: {cost} gold
              <small>
                {damage} damage{hitsAll && " to all"}, covers {coverage(road, selected, reach)}
              </small>
            </button>
          );
        })}
      </div>
    );
  }

  const { cost, damage } = TOWERS[tower.kind];

  return (
    <div className="tools">
      <b>
        {TOWER_NAMES[tower.kind]}, level {tower.level}
      </b>
      <span>{damage * tower.level} damage on the framed road tiles</span>
      {tower.level < MAX_LEVEL ? (
        <button
          type="button"
          disabled={cost > gold}
          onClick={() => onAction({ type: "upgrade", cell: selected })}
        >
          Improve: {cost} gold
          <small>{damage * (tower.level + 1)} damage</small>
        </button>
      ) : (
        <span>Highest level</span>
      )}
    </div>
  );
}

/** Everything beside the land: the next wave, building, and the horn. */
export function SiegePanel({ state, selected, onAction }: PanelProps) {
  if (state.isFighting) {
    return (
      <aside className="side">
        <p role="status">
          <b>The wave attacks!</b>
        </p>
        <p>{state.queue.length} still to come</p>
        <button type="button" onClick={() => onAction({ type: "finish" })}>
          Skip to the end
        </button>
      </aside>
    );
  }

  if (state.wave === WAVES.length || state.hearts === 0) {
    return (
      <aside className="side">
        <p role="status">
          <b>The siege is over.</b>
        </p>
      </aside>
    );
  }

  return (
    <aside className="side">
      <NextWave state={state} />
      <Workshop state={state} selected={selected} onAction={onAction} />
      <button type="button" className="horn" onClick={() => onAction({ type: "horn" })}>
        Sound the horn
      </button>
    </aside>
  );
}
