import { memo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellName } from "@/utils/grid.utils";
import {
  type Content,
  costOf,
  frontier,
  GIFTS,
  type Gift,
  isMonster,
  type LairAction,
  type LairState,
  MAP,
  MONSTERS,
  obstacle,
} from "./lair.utils";
import { Picture } from "./lair-pictures.component";

/** What a room means for the next tap. */
type Access = "cleared" | "far" | "open" | "deadly" | "shut";

/** Names of the gifts on their buttons. */
const GIFT_NAMES: Readonly<Record<Gift, string>> = {
  attack: `+${GIFTS.attack} attack`,
  armour: `+${GIFTS.armour} armour`,
  life: `+${GIFTS.life} life`,
};

/** Props of {@link Room}. */
interface RoomProps {
  /** Position on the map. */
  room: number;
  /** What is in it. */
  content: Content;
  /** What it means now. */
  access: Access;
  /** The hero is here. */
  isHero: boolean;
  /** A key is needed. */
  isLocked: boolean;
  /** Life the fight costs now; 0 where it does not matter. */
  cost: number;
  /** Passage to the room on the right. */
  hasRight: boolean;
  /** Passage to the room below. */
  hasBelow: boolean;
  /** Enters it. */
  onTap: (room: number) => void;
}

/** What a tap on the room would do. */
function hintOf({ access, content, cost }: Pick<RoomProps, "access" | "content" | "cost">) {
  if (access === "shut") return "needs a key";

  if (access === "deadly") return `−${cost}: deadly`;

  if (access !== "open") return null;

  if (isMonster(content)) return cost === 0 ? "costs nothing" : `−${cost} life`;

  if (content === "shrine") return "make a wish";

  return content === "empty" ? "enter" : "take it";
}

/** One room; it is only drawn again when it changes. */
const Room = memo(function Room(props: RoomProps) {
  const { room, content, access, isHero, isLocked, hasRight, hasBelow, onTap } = props;
  const isCleared = access === "cleared";
  const picture = isHero ? "hero" : isCleared && content !== "entrance" ? "empty" : content;
  const hint = hintOf(props);
  const classes = [access, hasRight && "right", hasBelow && "below"].filter(Boolean).join(" ");

  return (
    <button
      type="button"
      className={classes}
      aria-label={[
        `${cellName(room, MAP.cols)}: ${isCleared ? "cleared" : content}`,
        isHero && "you are here",
        isLocked && "locked",
        hint,
      ]
        .filter(Boolean)
        .join(", ")}
      onClick={() => onTap(room)}
    >
      {picture !== "empty" && <Picture name={picture} />}
      {!isCleared && (
        <span>
          {content}
          {isMonster(content) && (
            <small>
              <Picture name="heart" />
              {MONSTERS[content].health} <Picture name="blade" />
              {MONSTERS[content].strength}
            </small>
          )}
        </span>
      )}
      {hint && <b>{hint}</b>}
      {isLocked && !isCleared && (
        <i>
          <Picture name="lock" />
        </i>
      )}
    </button>
  );
});

/** The dungeon and, beside it, what the dragon would cost and the choice at the shrine. */
export function LairBoard({ state, over, onAction }: BoardProps<LairAction, LairState>) {
  const { rooms, locked, passages, cleared, life, keys } = state;
  const [shrine, setShrine] = useState<number | null>(null);
  const reachable = frontier(state);
  const isAtShrine = !over && shrine !== null && reachable.includes(shrine);
  const dragon = costOf("dragon", state);
  const onTap = useStableCallback((room: number) => {
    if (rooms[room] === "shrine" && reachable.includes(room)) setShrine(room);
    else onAction({ room });
  });
  const accessOf = (room: number): Access => {
    if (cleared.includes(room)) return "cleared";

    if (over || !reachable.includes(room)) return "far";

    const problem = obstacle(state, room);

    if (problem === null) return "open";

    return problem === "key" ? "shut" : "deadly";
  };
  const isJoined = (a: number, b: number) => passages.some(([from, to]) => from === a && to === b);

  return (
    <>
      <BoardGrid cols={MAP.cols} rows={MAP.rows} label="Dungeon" className="lair">
        {rooms.map((content, room) => {
          const access = accessOf(room);

          return (
            <Room
              // biome-ignore lint/suspicious/noArrayIndexKey: a room is its position
              key={room}
              room={room}
              content={content}
              access={access}
              isHero={cleared.at(-1) === room}
              isLocked={locked.includes(room)}
              cost={
                isMonster(content) && (access === "open" || access === "deadly")
                  ? costOf(content, state)
                  : 0
              }
              hasRight={isJoined(room, room + 1)}
              hasBelow={isJoined(room, room + MAP.cols)}
              onTap={onTap}
            />
          );
        })}
      </BoardGrid>
      <aside className="side lair-side">
        {isAtShrine ? (
          <div className="tools">
            <b>The shrine grants one wish:</b>
            {(Object.keys(GIFTS) as Gift[]).map((gift) => (
              <button
                key={gift}
                type="button"
                onClick={() => {
                  setShrine(null);
                  onAction({ room: shrine, gift });
                }}
              >
                {GIFT_NAMES[gift]}
              </button>
            ))}
            <button type="button" className="sm" onClick={() => setShrine(null)}>
              Later
            </button>
          </div>
        ) : (
          <>
            <p role="status">
              <b>{over ? "The adventure is over." : "Slay the dragon!"}</b>
            </p>
            {!over && (
              <>
                <p>
                  It would cost you <b>{dragon} life</b> now. You have <b>{life}</b>
                  {dragon < life ? ": enough!" : "."}
                </p>
                <p>Tap a framed room to go there. Cleared rooms are free to cross.</p>
              </>
            )}
            <p>Keys: {keys}</p>
            <ul>
              <li>
                <Picture name="heart" />
                Health of a monster
              </li>
              <li>
                <Picture name="blade" />
                Its strength
              </li>
            </ul>
          </>
        )}
      </aside>
    </>
  );
}
