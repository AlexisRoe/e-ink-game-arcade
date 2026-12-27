import { useEffect, useMemo, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { MAP } from "./dungeon.constants";
import type { DungeonAction, DungeonState } from "./dungeon.types";
import { obstacle } from "./dungeon.utils";
import { effectOf } from "./dungeon-effect.utils";
import { heroWay } from "./dungeon-map.utils";
import { OBSTACLE_TEXTS } from "./dungeon-names.constants";
import { DungeonPanel, type Tool } from "./dungeon-panel.component";
import { fullHealth } from "./dungeon-raid.utils";
import { Tile, type TileProps } from "./dungeon-tile.component";

/** Time between two steps of a raid in milliseconds; slow enough for an e-ink refresh. */
export const STEP_INTERVAL_MS = 1000;

/** Entrance, treasure or throne. */
function placeOf({ entrance, treasure, throne }: DungeonState, cell: number): TileProps["place"] {
  if (cell === entrance) return "entrance";

  if (cell === treasure) return "treasure";

  return cell === throne ? "throne" : undefined;
}

/** The dungeon, and beside it the tools or the raid. */
export function DungeonBoard({
  state,
  over,
  isPaused = false,
  onAction,
}: BoardProps<DungeonAction, DungeonState>) {
  const { grounds, built, heroes, isRaided, step } = state;
  const [tool, setTool] = useState<Tool>("dig");
  const [selected, setSelected] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // Undo can take away the building that is shown.
  const shown = selected !== null && built[selected] ? selected : null;
  const effect = shown === null ? null : effectOf(state, shown);
  const { entrance, treasure, throne, level } = state;
  const way = useMemo(
    () => new Set(heroWay({ grounds, built, entrance, treasure, throne, level })),
    [grounds, built, entrance, treasure, throne, level],
  );
  const onTap = useStableCallback((cell: number) => {
    if (over) return;

    if (isRaided && heroes.some(({ at }) => at === cell)) {
      onAction({ type: "bolt", cell });

      return;
    }

    setNote(null);

    if (built[cell]) {
      setSelected(cell === shown ? null : cell);

      return;
    }

    setSelected(null);

    if (isRaided) return;

    const action: DungeonAction & { cell: number } =
      tool === "dig"
        ? { type: grounds[cell] === "floor" ? "fill" : "dig", cell }
        : { type: "build", cell, kind: tool };
    const problem = obstacle(state, action);

    if (problem) setNote(OBSTACLE_TEXTS[problem]);
    else onAction(action);
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: every step starts the next timer
  useEffect(() => {
    if (!isRaided || over || isPaused) return;

    const timer = setTimeout(() => onAction({ type: "step" }), STEP_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [isRaided, over, isPaused, step, onAction]);

  return (
    <>
      <BoardGrid cols={MAP.cols} rows={MAP.rows} label="Dungeon" className="framed dungeon">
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
              fullHealth={item ? fullHealth(item) : 0}
              hero={here[0]?.kind}
              heroHealth={here[0]?.health ?? 0}
              heroCount={here.length}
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
        onAction={(action) => {
          // The raid starts with a clear view.
          if (action.type === "open") setSelected(null);

          onAction(action);
        }}
      />
    </>
  );
}
