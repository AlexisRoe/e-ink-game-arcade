import type { ReactNode } from "react";
import type { EnemyKind, TowerKind } from "./siege.utils";

/** Everything that has a picture. */
export type PictureName = TowerKind | EnemyKind | "castle" | "gate";

/** Pictures on a 40 × 40 area. */
const PICTURES: Readonly<Record<PictureName, ReactNode>> = {
  archers: (
    <path d="M10,37V17H6V7h6v4h5V7h6v4h5V7h6v10h-4v20zM20,18v10M16,22l4,-4l4,4" fill="none" />
  ),
  ballista: (
    <path d="M5,18q15,-14 30,0M5,18l15,6l15,-6M20,4v32M15,9l5,-6l5,6M11,36h18" fill="none" />
  ),
  catapult: (
    <>
      <path d="M5,28h30M12,28L27,12M20,20v8" fill="none" />
      <circle cx="30" cy="9" r="5" fill="currentColor" />
      <circle cx="11" cy="33" r="4" fill="none" />
      <circle cx="29" cy="33" r="4" fill="none" />
    </>
  ),
  soldier: (
    <>
      <path d="M7,36c0,-11 3,-17 10,-17s10,6 10,17z" fill="currentColor" />
      <circle cx="17" cy="11" r="6" fill="currentColor" />
      <path d="M33,5v31M30,10l3,-6l3,6" fill="none" />
    </>
  ),
  rider: (
    <path
      d="M12,36h19c1,-13 0,-21 -9,-26l-3,-6l-3,6c-5,3 -8,8 -11,13l4,5l8,-4c0,5 -5,7 -5,12z"
      fill="currentColor"
    />
  ),
  knight: (
    <>
      <path d="M8,36V17a12,13 0 0 1 24,0v19z" fill="currentColor" />
      <path d="M12,18h16M20,18v13" stroke="var(--paper)" strokeWidth="3" />
    </>
  ),
  ram: (
    <>
      <path d="M5,17L20,5L35,17" fill="none" />
      <path d="M3,20h26l8,4l-8,4h-26z" fill="currentColor" />
      <circle cx="11" cy="33" r="4" fill="none" />
      <circle cx="26" cy="33" r="4" fill="none" />
    </>
  ),
  castle: (
    <path d="M4,37V8h6v5h4V8h4v5h4V8h4v5h4V8h6v29h-12v-7a4,4 0 0 0 -8,0v7z" fill="currentColor" />
  ),
  gate: <path d="M8,20h22M22,11l9,9l-9,9" fill="none" />,
};

/** Picture of a tower, an enemy, the castle, or the arrow where enemies come in. */
export function Picture({ name }: { name: PictureName }) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
    >
      {PICTURES[name]}
    </svg>
  );
}
