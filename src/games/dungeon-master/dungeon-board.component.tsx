import { useEffect, useMemo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { type Building, FINDS, type FindKind, MAP } from "./dungeon.constants";
import type { DungeonAction, DungeonState, WorkAction } from "./dungeon.types";
import { obstacle } from "./dungeon.utils";
import { DungeonBackdrop } from "./dungeon-backdrop.component";
import { effectOf } from "./dungeon-effect.utils";
import { DungeonFrame } from "./dungeon-frame.component";
import { heroWay } from "./dungeon-map.utils";
import { FIND_NAMES, OBSTACLE_TEXTS } from "./dungeon-names.constants";
import { DungeonPanel, type Tool } from "./dungeon-panel.component";
import { isRunning } from "./dungeon-raid.utils";
import { fullHealth, restOf } from "./dungeon-rooms.utils";
import { Tile, type TileProps } from "./dungeon-tile.component";
import { hasPaladin } from "./dungeon-waves.utils";

/** Time between two steps in milliseconds; slow enough for an e-ink refresh. */
export const STEP_INTERVAL_MS = 1000;

/** Buildings that show when they rest. The others rest too shortly, or do not have to. */
const RESTING: readonly Building[] = ["kitchen", "crypt", "vent", "trapdoor", "altar"];

/** What digging out a find brings. */
const FIND_HINTS: Readonly<Record<FindKind, string>> = {
  trap: `spikes of level ${FINDS.trapLevel} appear where you dig it out.`,
  scroll: "dig it out for 1 more lightning in every wave.",
  voucher: "dig it out, and your next building is free.",
};

/** Entrance, treasure or throne. */
function placeOf({ entrance, treasure, throne }: DungeonState, cell: number): TileProps["place"] {
  if (cell === entrance) return "entrance";

  if (cell === treasure) return "treasure";

  return cell === throne ? "throne" : undefined;
}

/** The dungeon, and beside it the tools. */
export function DungeonBoard({
  state,
  over,
  isPaused = false,
  onAction,
}: BoardProps<DungeonAction, DungeonState>) {
  const { grounds, built, heroes, skeletons, clock, finds } = state;
  const runs = isRunning(state);
  const [tool, setTool] = useState<Tool>("dig");
  const [selected, setSelected] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // Undo can take away the building that is shown.
  const shown = selected !== null && built[selected] ? selected : null;
  const effect = shown === null ? null : effectOf(state, shown);
  const { entrance, treasure, throne } = state;
  const isIgnoringChests = hasPaladin(state);
  const way = useMemo(
    () => new Set(heroWay({ grounds, built, entrance, treasure, throne }, isIgnoringChests)),
    [grounds, built, entrance, treasure, throne, isIgnoringChests],
  );
  const onTap = useStableCallback((cell: number) => {
    if (over) return;

    if (heroes.some(({ at }) => at === cell)) {
      if (state.bolts > 0) onAction({ type: "bolt", cell });
      else setNote("No lightning is left in this wave.");

      return;
    }

    setNote(null);

    if (built[cell]) {
      setSelected(cell === shown ? null : cell);

      return;
    }

    setSelected(null);

    const action: WorkAction =
      tool === "dig"
        ? { type: grounds[cell] === "floor" ? "fill" : "dig", cell }
        : { type: "build", cell, kind: tool };
    const problem = obstacle(state, action);

    const find = finds.find((other) => other.cell === cell);

    if (problem && find) {
      setNote(`${FIND_NAMES[find.kind]}: ${FIND_HINTS[find.kind]} ${OBSTACLE_TEXTS[problem]}`);
    } else if (problem) setNote(OBSTACLE_TEXTS[problem]);
    else onAction(action);
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: every step starts the next timer
  useEffect(() => {
    if (!runs || over || isPaused) return;

    const timer = setTimeout(() => onAction({ type: "step" }), STEP_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [runs, over, isPaused, clock, onAction]);

  return (
    <>
      <DungeonBackdrop />
      <BoardGrid cols={MAP.cols} rows={MAP.rows} label="Dungeon" className="framed dungeon">
        <DungeonFrame />
        {grounds.map((ground, cell) => {
          const item = built[cell];
          const here = heroes
            .filter(({ at }) => at === cell)
            .toSorted((a, b) => b.health - a.health);

          return (
            <Tile
              // biome-ignore lint/suspicious/noArrayIndexKey: a tile is its position
              key={cell}
              cell={cell}
              ground={ground}
              place={placeOf(state, cell)}
              building={item?.kind}
              level={item?.level ?? 0}
              health={item?.health ?? 0}
              fullHealth={item ? fullHealth(item, state.master) : 0}
              find={finds.find((other) => other.cell === cell)?.kind}
              prisoners={item?.held ?? 0}
              isResting={item ? RESTING.includes(item.kind) && restOf(state, cell) > 0 : false}
              skeletonCount={skeletons.filter(({ at }) => at === cell).length}
              hero={here[0]?.kind}
              heroHealth={here[0]?.health ?? 0}
              heroCount={here.length}
              isFrozen={here.some((hero) => hero.isFrozen)}
              isBurning={here.some((hero) => hero.burning > 0)}
              hasChest={here.some((hero) => hero.hasChest)}
              isOnWay={way.has(cell)}
              isSelected={cell === shown}
              isCovered={effect?.tiles.includes(cell) ?? false}
              isPartner={effect?.partners.includes(cell) ?? false}
              onTap={onTap}
            />
          );
        })}
      </BoardGrid>
      <DungeonPanel
        state={state}
        tool={tool}
        selected={shown}
        effect={effect}
        note={note}
        onTool={(next) => {
          setTool(next);
          setSelected(null);
          setNote(null);
        }}
        onExplain={(text) => {
          setSelected(null);
          setNote(text);
        }}
        over={over}
        onAction={onAction}
      />
    </>
  );
}
