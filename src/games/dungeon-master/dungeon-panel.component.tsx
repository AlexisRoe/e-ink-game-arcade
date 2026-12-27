import { type Building, GOLD, MAX_LEVEL } from "./dungeon.constants";
import type { DungeonAction, DungeonState } from "./dungeon.types";
import { obstacle } from "./dungeon.utils";
import { basePriceOf, boltsPerWave, canClose, priceOf, refundOf } from "./dungeon-economy.utils";
import type { Effect } from "./dungeon-effect.types";
import { BUILDING_HINTS, BUILDING_NAMES, HERO_NAMES } from "./dungeon-names.constants";
import { OFFERED_BUILDINGS } from "./dungeon-offers.constants";
import { Picture } from "./dungeon-pictures.component";
import { healthOf, isRunning } from "./dungeon-raid.utils";
import { fullHealth, isRoom } from "./dungeon-rooms.utils";
import { waveOf } from "./dungeon-waves.utils";

/** What a tap on a free tile does. */
export type Tool = Building | "dig";

/** Props of {@link DungeonPanel}. */
interface PanelProps {
  /** Position to show. */
  state: DungeonState;
  /** The round is finished. */
  over: boolean;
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

/** The wave that is inside or comes next: who comes, with how much health, and the lightning. */
function Wave({ state }: Pick<PanelProps, "state">) {
  const { beaten, level, isWave, isGateOpen, queue, heroes, bolts, pause } = state;
  const coming = isGateOpen ? `Next wave in ${pause + 1}` : "Next wave";

  return (
    <div className="wave">
      <b>
        {isWave ? `${heroes.length} inside, ${queue.length} to come` : coming}
        {isWave && !isGateOpen && queue.length > 0 && " (waiting)"}
      </b>
      <ul className="heroes">
        {waveOf(state, beaten).map(({ kind, count, strength }) => (
          <li key={kind}>
            <Picture name={kind} />
            <span>
              <b>
                {count}× {HERO_NAMES[kind]}
              </b>
              <small>{healthOf({ kind, strength }, level)} health</small>
            </span>
          </li>
        ))}
      </ul>
      <p>
        <b>Lightning: {isWave ? bolts : boltsPerWave(state)}.</b> Tap heroes to strike.
      </p>
    </div>
  );
}

/** Details of a building, what it affects, and the ways to change it. */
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
  const full = fullHealth(item, state.master);
  const problem = obstacle(state, { type: "improve", cell: selected });

  return (
    <div className="details">
      <b>
        {BUILDING_NAMES[kind]}
        {!isRoom(kind) && `, level ${level}`}
        {full > 0 && `, health ${health} of ${full}`}
      </b>
      <p>{effect?.text}</p>
      <div className="pair">
        <button type="button" onClick={() => onAction({ type: "remove", cell: selected })}>
          Remove<small>+{refundOf(state, item)} gold</small>
        </button>
        {canImprove && (
          <button
            type="button"
            disabled={problem !== null}
            onClick={() => onAction({ type: "improve", cell: selected })}
          >
            Improve<small>{basePriceOf(state.master, kind)} gold</small>
          </button>
        )}
      </div>
    </div>
  );
}

/** Everything beside the dungeon: the wave, the tools and the gate. */
export function DungeonPanel(props: PanelProps) {
  const { state, over, tool, selected, effect, note, onTool, onAction } = props;
  const { isGateOpen } = state;

  if (over) {
    return (
      <aside className="side dungeon-side">
        <p role="status">
          <b>The waves are over.</b>
        </p>
      </aside>
    );
  }

  return (
    <aside className="side dungeon-side">
      <Wave state={state} />
      <fieldset className="palette" aria-label="Tool">
        {(["dig", ...OFFERED_BUILDINGS] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={selected === null && name === tool}
            onClick={() => onTool(name)}
          >
            <Picture name={name} />
            <span>
              {name === "dig" ? "Dig or fill" : BUILDING_NAMES[name]}
              <small>{name === "dig" ? GOLD.dig : priceOf(state, name)} gold</small>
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
      <div className="pair gate">
        <button
          type="button"
          disabled={!isRunning(state)}
          onClick={() => onAction({ type: "finish" })}
        >
          Skip wave
        </button>
        <button
          type="button"
          className="pri"
          disabled={isGateOpen && !canClose(state)}
          onClick={() => onAction({ type: isGateOpen ? "close" : "open" })}
        >
          {isGateOpen ? "Close gate" : "Open gate"}
        </button>
      </div>
    </aside>
  );
}
