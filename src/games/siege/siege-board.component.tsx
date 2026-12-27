import { memo, useEffect, useState } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { BoardGrid } from "@/features/board/board-grid.component";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { cellName, range } from "@/utils/grid.utils";
import {
  type EnemyKind,
  isInReach,
  LAND,
  type SiegeAction,
  type SiegeState,
  TILES,
  TOWERS,
  type TowerKind,
} from "./siege.utils";
import { ENEMY_NAMES, TOWER_NAMES } from "./siege-names.constants";
import { SiegePanel } from "./siege-panel.component";
import { Picture } from "./siege-pictures.component";

/** Time between two steps of a wave in milliseconds; slow enough for an e-ink refresh. */
export const STEP_INTERVAL_MS = 1000;

/** Levels of a tower as they are written on it. */
const NUMERALS = ["", "I", "II", "III"];

/** Props of {@link Tile}. */
interface TileProps {
  /** Position on the land. */
  cell: number;
  /** What the tile is. */
  ground: "land" | "road" | "gate" | "castle";
  /** Tower on it. */
  tower: TowerKind | undefined;
  /** Level of the tower. */
  level: number;
  /** Strongest enemy on it. */
  enemy: EnemyKind | undefined;
  /** Health of that enemy. */
  health: number;
  /** Number of enemies on it. */
  count: number;
  /** The tile is chosen. */
  isSelected: boolean;
  /** The chosen tower can hit it. */
  isCovered: boolean;
  /** Chooses the tile. */
  onTap: (cell: number) => void;
}

/** One tile; it is only drawn again when something on it changes. */
const Tile = memo(function Tile(props: TileProps) {
  const { cell, ground, tower, level, enemy, health, count, isSelected, isCovered, onTap } = props;
  const picture = tower ?? enemy ?? (ground === "castle" || ground === "gate" ? ground : null);
  const content = [
    tower && `${TOWER_NAMES[tower]}, level ${level}`,
    enemy && `${ENEMY_NAMES[enemy]}, health ${health}`,
    count > 1 && `${count} enemies`,
  ].filter(Boolean);
  const classes = [ground, tower && "tower", isSelected && "selected", isCovered && "covered"];

  return (
    <button
      type="button"
      className={classes.filter(Boolean).join(" ")}
      aria-label={[`${cellName(cell, LAND.cols)}: ${ground}`, ...content].join(", ")}
      onClick={() => onTap(cell)}
    >
      {picture && <Picture name={picture} />}
      {tower && <span>{NUMERALS[level]}</span>}
      {enemy && <span>{health}</span>}
      {count > 1 && <b>×{count}</b>}
    </button>
  );
});

/** Kind of ground on a tile. */
function groundOf(road: readonly number[], cell: number): TileProps["ground"] {
  const index = road.indexOf(cell);

  if (index < 0) return "land";

  if (index === 0) return "gate";

  return index === road.length - 1 ? "castle" : "road";
}

/** The land with its road, the towers and the enemies, and the panel at the side. */
export function SiegeBoard({ state, over, onAction }: BoardProps<SiegeAction, SiegeState>) {
  const [selected, setSelected] = useState<number | null>(null);
  const { road, towers, enemies, isFighting, step } = state;
  const chosen = selected === null ? null : towers[selected];
  const onTap = useStableCallback((cell: number) =>
    setSelected(road.includes(cell) || cell === selected ? null : cell),
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: every step starts the next timer
  useEffect(() => {
    if (!isFighting || over) return;

    const timer = setTimeout(() => onAction({ type: "step" }), STEP_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [isFighting, over, step, onAction]);

  return (
    <>
      <BoardGrid cols={LAND.cols} rows={LAND.rows} label="Land" className="framed siege">
        {range(TILES).map((cell) => {
          const here = enemies
            .filter(({ at }) => road[at] === cell)
            .toSorted((a, b) => b.health - a.health);
          const ground = groundOf(road, cell);

          return (
            <Tile
              key={cell}
              cell={cell}
              ground={ground}
              tower={towers[cell]?.kind}
              level={towers[cell]?.level ?? 0}
              enemy={here[0]?.kind}
              health={here[0]?.health ?? 0}
              count={here.length}
              isSelected={cell === selected}
              isCovered={
                selected !== null &&
                !!chosen &&
                (ground === "road" || ground === "gate") &&
                isInReach(selected, cell, TOWERS[chosen.kind].reach)
              }
              onTap={onTap}
            />
          );
        })}
      </BoardGrid>
      <SiegePanel state={state} selected={selected} onAction={onAction} />
    </>
  );
}
