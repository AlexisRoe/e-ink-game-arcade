import { memo } from "react";
import { cellName } from "@/utils/grid.utils";
import { type Building, type FindKind, type HeroKind, MAP } from "./dungeon.constants";
import type { Ground } from "./dungeon.types";
import { BUILDING_NAMES, FIND_NAMES, HERO_NAMES } from "./dungeon-names.constants";
import { Picture, type PictureName } from "./dungeon-pictures.component";
import { isRoom } from "./dungeon-rooms.utils";

/** Levels as they are written on a building. */
const NUMERALS = ["", "I", "II", "III"];

/** Props of {@link Tile}. All of them are plain values, so unchanged tiles are not drawn again. */
export interface TileProps {
  /** Position in the mountain. */
  cell: number;
  /** What it is made of. */
  ground: Ground;
  /** Entrance, treasure or throne. */
  place: "entrance" | "treasure" | "throne" | undefined;
  /** What is hidden in it. */
  find: FindKind | undefined;
  /** What is built on it. */
  building: Building | undefined;
  /** Its level. */
  level: number;
  /** Health of the minion or gold chest; 0 when a minion has fallen. */
  health: number;
  /** Full health of it; 0 for everything without health. */
  fullHealth: number;
  /** Heroes held in the prison on it. */
  prisoners: number;
  /** What is built on it has to rest. */
  isResting: boolean;
  /** Number of skeletons on it. */
  skeletonCount: number;
  /** Most important hero on it. */
  hero: HeroKind | undefined;
  /** Health of that hero. */
  heroHealth: number;
  /** Number of heroes on it. */
  heroCount: number;
  /** One of them is stuck in ice. */
  isFrozen: boolean;
  /** One of them burns. */
  isBurning: boolean;
  /** One of them carries a chest. */
  hasChest: boolean;
  /** The heroes walk over it. */
  isOnWay: boolean;
  /** Its details are shown. */
  isSelected: boolean;
  /** The shown building has an effect on it. */
  isCovered: boolean;
  /** It helps the shown building, or is helped by it. */
  isPartner: boolean;
  /** Uses the chosen tool, or shows details. */
  onTap: (cell: number) => void;
}

/** One tile of the dungeon. */
export const Tile = memo(function Tile(props: TileProps) {
  const { cell, ground, place, building, level, health, fullHealth, isOnWay, onTap } = props;
  const { hero, heroHealth, heroCount, hasChest, isSelected, isCovered, isPartner } = props;
  const { find, prisoners, isResting, skeletonCount, isFrozen, isBurning } = props;
  const signs = (["frozen", "burning"] as const).filter((sign) =>
    sign === "frozen" ? isFrozen : isBurning,
  );
  const skeleton = skeletonCount > 0 ? "skeleton" : undefined;
  const hasHealth = fullHealth > 0;
  const isFallen = hasHealth && health === 0;
  const isRock = ground !== "floor";
  const material: PictureName | undefined =
    ground === "vein" || ground === "granite" ? ground : undefined;
  const picture =
    hero ?? skeleton ?? (isFallen ? undefined : building) ?? place ?? find ?? material;
  const words = [
    place,
    !building && find && `${FIND_NAMES[find]} to dig out`,
    building && `${BUILDING_NAMES[building]}, level ${level}`,
    hasHealth && (isFallen ? "fallen" : `health ${health}`),
    prisoners > 0 && `${prisoners} ${prisoners === 1 ? "prisoner" : "prisoners"}`,
    isResting && "resting",
    skeletonCount > 0 && `${skeletonCount} ${skeletonCount === 1 ? "skeleton" : "skeletons"}`,
    hero && `${HERO_NAMES[hero]}, health ${heroHealth}`,
    heroCount > 1 && `${heroCount} heroes`,
    isFrozen && "frozen",
    isBurning && "burning",
    hasChest && "with a chest",
    isOnWay && "on the way of the heroes",
    isCovered && "affected",
    isPartner && "helped or helping",
  ].filter(Boolean);
  const classes = [
    isRock ? "rock" : "floor",
    building && isRock && "set",
    !building && find && "find",
    isSelected && "selected",
    isCovered && "covered",
    isPartner && "partner",
  ];

  return (
    <button
      type="button"
      className={classes.filter(Boolean).join(" ")}
      aria-label={[`${cellName(cell, MAP.cols)}: ${ground}`, ...words].join(", ")}
      onClick={() => onTap(cell)}
    >
      {picture && <Picture name={picture} />}
      {!picture && (isOnWay || isFallen) && <i>{isFallen ? "×" : "•"}</i>}
      {hero ? (
        <span>{heroHealth}</span>
      ) : (
        !skeleton && building && !isFallen && hasHealth && <span>{health}</span>
      )}
      {!hero && !skeleton && building && !isRoom(building) && !isFallen && (
        <em>{NUMERALS[level]}</em>
      )}
      {signs.length > 0 && (
        <em>
          {signs.map((sign) => (
            <Picture key={sign} name={sign} />
          ))}
        </em>
      )}
      {!hero && prisoners > 0 && <span>{prisoners}</span>}
      {!hero && isResting && (
        <b>
          <Picture name="resting" />
        </b>
      )}
      {!hero && skeletonCount > 1 && <b>×{skeletonCount}</b>}
      {isPartner && <u>+</u>}
      {(heroCount > 1 || hasChest) && (
        <b>
          {heroCount > 1 && `×${heroCount}`}
          {hasChest && <Picture name="treasure" />}
        </b>
      )}
    </button>
  );
});
