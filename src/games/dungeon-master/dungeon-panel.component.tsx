import { memo } from "react";
import { Tabs } from "@/features/dialogs/tabs.component";
import {
  BOSSES,
  type Building,
  GOLD,
  type HeroKind,
  MAX_LEVEL,
  MINIONS,
  PRISON,
  ROOMS,
  TRAPS,
} from "./dungeon.constants";
import type { DungeonAction, DungeonState } from "./dungeon.types";
import { obstacle } from "./dungeon.utils";
import { basePriceOf, boltsPerWave, canClose, priceOf, refundOf } from "./dungeon-economy.utils";
import type { Effect } from "./dungeon-effect.types";
import { BUILDING_HINTS, BUILDING_NAMES, HERO_NAMES } from "./dungeon-names.constants";
import { OFFERED_BUILDINGS } from "./dungeon-offers.constants";
import { Picture } from "./dungeon-pictures.component";
import { healthOf, isRunning } from "./dungeon-raid.utils";
import { fullHealth, isRoom } from "./dungeon-rooms.utils";
import { canRansom, canTrade, ransomOf, sacrificeOf } from "./dungeon-support.utils";
import { waveOf } from "./dungeon-waves.utils";

/** What a tap on a free tile does. */
export type Tool = Building | "dig";

/** The tabs of the palette, with everything that can be chosen in them. */
const FAMILIES = [
  { id: "traps", title: "Traps", kinds: TRAPS },
  { id: "minions", title: "Minions", kinds: MINIONS },
  { id: "rooms", title: "Rooms", kinds: ROOMS },
].map(({ id, title, kinds }) => ({
  id,
  title,
  kinds: kinds.filter((kind) => OFFERED_BUILDINGS.includes(kind)),
}));

/** True for the hero that leads a last wave. */
const isBoss = (kind: HeroKind): boolean => (BOSSES as readonly HeroKind[]).includes(kind);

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
  const lightning = isWave ? bolts : boltsPerWave(state);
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
              <b>{isBoss(kind) ? `${HERO_NAMES[kind]}, boss` : `${count}× ${HERO_NAMES[kind]}`}</b>
              <small>{healthOf({ kind, strength }, level)} health</small>
            </span>
          </li>
        ))}
      </ul>
      <p>
        <b>Lightning: {lightning}.</b>{" "}
        {boltsPerWave(state) === 0 && lightning === 0
          ? "Only an altar brings some."
          : "Tap heroes to strike."}
      </p>
    </div>
  );
}

/** Uses of a building besides removing and improving it: a prison's, or a minion's at an altar. */
function Uses({
  state,
  cell,
  onAction,
}: Pick<PanelProps, "state" | "onAction"> & { cell: number }) {
  const item = state.built[cell];

  if (item?.kind === "prison") {
    return (
      <>
        <button
          type="button"
          disabled={!canRansom(state, cell)}
          onClick={() => onAction({ type: "ransom", cell })}
        >
          Ransom<small>+{ransomOf(state, cell)} gold</small>
        </button>
        <button
          type="button"
          disabled={!canTrade(state, cell)}
          onClick={() => onAction({ type: "trade", cell })}
        >
          Trade {PRISON.trade}
          <small>+{PRISON.life} life</small>
        </button>
      </>
    );
  }

  const bolts = sacrificeOf(state, cell);

  return (
    bolts > 0 && (
      <button type="button" onClick={() => onAction({ type: "sacrifice", cell })}>
        Sacrifice
        <small>
          +{bolts} {bolts === 1 ? "bolt" : "bolts"}
        </small>
      </button>
    )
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
        {kind === "prison" && `, ${item.held} of ${PRISON.most} prisoners`}
      </b>
      <p>{effect?.text}</p>
      <div className="pair">
        <button type="button" onClick={() => onAction({ type: "remove", cell: selected })}>
          Remove<small>+{refundOf(state, item)} gold</small>
        </button>
        <Uses state={state} cell={selected} onAction={onAction} />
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

/** Props of {@link ToolButton}. */
interface ToolButtonProps {
  /** The tool. */
  name: Tool;
  /** Its price in words. */
  price: string;
  /** It is the chosen one. */
  isChosen: boolean;
  /** Chooses it. */
  onTool: (tool: Tool) => void;
}

/** One tool with its picture and price. */
const ToolButton = memo(function ToolButton({ name, price, isChosen, onTool }: ToolButtonProps) {
  return (
    <button type="button" aria-pressed={isChosen} onClick={() => onTool(name)}>
      <Picture name={name} />
      <span>
        {name === "dig" ? "Dig or fill" : BUILDING_NAMES[name]}
        <small>{price}</small>
      </span>
    </button>
  );
});

/** The tools: digging, and below it a tab for every family of buildings. */
function Palette({
  state,
  tool,
  selected,
  onTool,
}: Omit<PanelProps, "over" | "effect" | "note" | "onAction">) {
  const isChosen = (name: Tool) => selected === null && name === tool;

  return (
    <fieldset className="tool-choice" aria-label="Tool">
      <div className="palette">
        <ToolButton
          name="dig"
          price={`${GOLD.dig} gold`}
          isChosen={isChosen("dig")}
          onTool={onTool}
        />
        {state.hasVoucher && <p>Voucher: the next building is free.</p>}
      </div>
      <Tabs
        label="Buildings"
        tabs={FAMILIES.map(({ id, title, kinds }) => ({
          id,
          title,
          content: (
            <div className="palette">
              {kinds.map((name) => (
                <ToolButton
                  key={name}
                  name={name}
                  price={state.hasVoucher ? "free" : `${priceOf(state, name)} gold`}
                  isChosen={isChosen(name)}
                  onTool={onTool}
                />
              ))}
            </div>
          ),
        }))}
      />
    </fieldset>
  );
}

/** What the chosen tool does. Its name helps when its tab is not the open one. */
function ToolHint({ tool }: Pick<PanelProps, "tool">) {
  return tool === "dig" ? (
    <>
      Tap rock to dig, or free floor to fill it. Diamonds are gold. Whatever else shows in the rock
      is yours when you dig it out.
    </>
  ) : (
    <>
      <b>{BUILDING_NAMES[tool]}.</b> {BUILDING_HINTS[tool]}
    </>
  );
}

/** Everything beside the dungeon: the wave, the tools and the gate. */
export function DungeonPanel(props: PanelProps) {
  const { state, over, tool, selected, effect, note, onTool, onAction } = props;
  const { isGateOpen } = state;
  const isLocked = isGateOpen && !canClose(state);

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
      <Palette state={state} tool={tool} selected={selected} onTool={onTool} />
      {selected === null ? (
        <p role="status" className="details">
          {note ?? <ToolHint tool={tool} />}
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
          disabled={isLocked}
          onClick={() => onAction({ type: isGateOpen ? "close" : "open" })}
        >
          {isGateOpen ? "Close gate" : "Open gate"}
          {isLocked && <small>locked on Hard</small>}
        </button>
      </div>
    </aside>
  );
}
