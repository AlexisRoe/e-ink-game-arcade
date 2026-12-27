import {
  BUILDINGS,
  type Building,
  COSTS,
  GOLD,
  HEROES,
  MAX_LEVEL,
  RAIDS,
} from "./dungeon.constants";
import type { DungeonAction, DungeonState } from "./dungeon.types";
import { isRoom, refundOf } from "./dungeon.utils";
import type { Effect } from "./dungeon-effect.utils";
import { BUILDING_HINTS, BUILDING_NAMES, HERO_NAMES } from "./dungeon-names.constants";
import { Picture } from "./dungeon-pictures.component";
import { fullHealth, healthOf } from "./dungeon-raid.utils";

/** What a tap on a free tile does. */
export type Tool = Building | "dig";

/** Props of {@link DungeonPanel}. */
interface PanelProps {
  /** Position to show. */
  state: DungeonState;
  /** Chosen tool. */
  tool: Tool;
  /** Tile whose building is shown, or null. */
  selected: number | null;
  /** What that building affects, or null. */
  effect: Effect | null;
  /** Why the last tap did nothing, or null. */
  note: string | null;
  /** Chooses a tool. */
  onTool: (tool: Tool) => void;
  /** Plays an action. */
  onAction: (action: DungeonAction) => void;
}

/** The heroes of the next raid, with their health and what they want. */
function NextRaid({ state: { raid, level } }: Pick<PanelProps, "state">) {
  return (
    <ul className="heroes">
      {(RAIDS[raid] ?? []).map(([kind, count]) => (
        <li key={kind}>
          <Picture name={kind} />
          <span>
            <b>
              {count} × {HERO_NAMES[kind]}
            </b>
            <small>
              health {healthOf(kind, level)}, wants{" "}
              {HEROES[kind].goal === "treasure" ? "the treasure" : "your head"}
            </small>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Details of a building and what it affects; between the raids also the ways to change it. */
function Details({
  state,
  selected,
  effect,
  onAction,
}: Pick<PanelProps, "state" | "selected" | "effect" | "onAction">) {
  const item = selected === null ? null : state.built[selected];

  if (selected === null || !item) return null;

  const { kind, level, health } = item;
  const canImprove = !isRoom(kind) && level < MAX_LEVEL;

  return (
    <div className="details">
      <b>
        {BUILDING_NAMES[kind]}
        {!isRoom(kind) && `, level ${level}`}
        {fullHealth(item) > 0 && `, health ${health} of ${fullHealth(item)}`}
      </b>
      <p>{effect?.text}</p>
      {!state.isRaided && (
        <div className="pair">
          <button type="button" onClick={() => onAction({ type: "remove", cell: selected })}>
            Remove<small>+{refundOf(item)} gold</small>
          </button>
          {canImprove && (
            <button
              type="button"
              disabled={COSTS[kind] > state.gold}
              onClick={() => onAction({ type: "improve", cell: selected })}
            >
              Improve<small>{COSTS[kind]} gold</small>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Everything beside the dungeon: the next raid, the tools and the gate. */
export function DungeonPanel(props: PanelProps) {
  const { state, tool, selected, effect, note, onTool, onAction } = props;

  if (state.isRaided) {
    const { queue, bolts } = state;

    return (
      <aside className="side dungeon-side">
        <p role="status">
          <b>Heroes are in the dungeon!</b>
        </p>
        <p>{queue.length} still to come</p>
        <p>
          <b>Lightning: {bolts} left.</b> {bolts > 0 && "Tap heroes to strike them."}
        </p>
        <button type="button" onClick={() => onAction({ type: "finish" })}>
          Skip to the end
        </button>
        <Details state={state} selected={selected} effect={effect} onAction={onAction} />
      </aside>
    );
  }

  if (state.raid === RAIDS.length || state.life === 0 || state.chests === 0) {
    return (
      <aside className="side dungeon-side">
        <p role="status">
          <b>The raids are over.</b>
        </p>
      </aside>
    );
  }

  return (
    <aside className="side dungeon-side">
      <NextRaid state={state} />
      <fieldset className="palette" aria-label="Tool">
        {(["dig", ...BUILDINGS] as const).map((name) => (
          <button
            key={name}
            type="button"
            className={name}
            aria-pressed={selected === null && name === tool}
            onClick={() => onTool(name)}
          >
            <Picture name={name} />
            <span>
              {name === "dig" ? "Dig or fill" : BUILDING_NAMES[name]}
              <small>{name === "dig" ? GOLD.dig : COSTS[name]} gold</small>
            </span>
          </button>
        ))}
      </fieldset>
      {selected === null ? (
        <p role="status" className="details">
          {note ??
            (tool === "dig"
              ? "Tap rock to dig, or free floor to fill it. Diamonds are gold."
              : BUILDING_HINTS[tool])}
        </p>
      ) : (
        <Details state={state} selected={selected} effect={effect} onAction={onAction} />
      )}
      <button type="button" className="gate" onClick={() => onAction({ type: "open" })}>
        Open the gate
      </button>
    </aside>
  );
}
