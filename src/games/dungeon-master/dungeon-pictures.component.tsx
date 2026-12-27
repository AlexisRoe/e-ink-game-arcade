import type { ReactNode } from "react";
import type { Building, FindKind, HeroKind } from "./dungeon.constants";

/** Everything that has a picture. */
export type PictureName =
  | Building
  | HeroKind
  | FindKind
  | "dig"
  | "entrance"
  | "treasure"
  | "throne"
  | "bolt"
  | "vein"
  | "granite"
  | "skeleton"
  | "frozen"
  | "burning"
  | "resting";

/** Pictures on a 40 × 40 area. Heroes are filled, minions have horns or ears and white faces. */
const PICTURES: Readonly<Record<PictureName, ReactNode>> = {
  dig: <path d="M8,34L26,14M12,8q14,-2 22,16q-6,-8 -14,-10q-6,-4 -8,-6z" fill="none" />,
  entrance: (
    <>
      <path d="M8,37V17a12,12 0 0 1 24,0v20z" fill="none" />
      <path d="M12,25h14M21,19l6,6l-6,6" fill="none" />
    </>
  ),
  treasure: (
    <>
      <path d="M5,18a8,9 0 0 1 8,-9h14a8,9 0 0 1 8,9v16H5z" fill="currentColor" />
      <path d="M5,20h30M20,17v8" stroke="var(--paper)" strokeWidth="3" />
    </>
  ),
  throne: (
    <>
      <path d="M8,37V6l6,6l6,-8l6,8l6,-6v31z" fill="currentColor" />
      <path d="M14,20l5,3M26,20l-5,3M14,30q6,-4 12,0" stroke="var(--paper)" fill="none" />
    </>
  ),
  bolt: <path d="M23,3L9,23h9l-3,14l16,-21h-10z" fill="currentColor" />,
  vein: (
    <path
      d="M12,8l5,5l-5,5l-5,-5zM28,14l5,5l-5,5l-5,-5zM15,24l5,5l-5,5l-5,-5z"
      fill="var(--paper)"
    />
  ),
  granite: <path d="M4,4l32,32M20,4l16,16M4,20l16,16M36,4L4,36M20,4L4,20M36,20L20,36" />,
  spikes: <path d="M3,35l5,-22l5,22l5,-22l5,22l5,-22l5,22z" fill="var(--paper)" />,
  tar: (
    <>
      <path
        d="M5,25c-2,-9 8,-9 11,-13c4,-5 13,-3 13,4c0,4 8,4 6,11c-2,8 -28,9 -30,-2z"
        fill="currentColor"
      />
      <circle cx="18" cy="22" r="3" fill="var(--paper)" stroke="none" />
      <circle cx="26" cy="26" r="2" fill="var(--paper)" stroke="none" />
    </>
  ),
  crossbow: (
    <>
      <path d="M5,20q15,-14 30,0M5,20l15,7l15,-7M20,5v31" fill="none" />
      <path d="M15,11l5,-7l5,7" fill="none" />
    </>
  ),
  decoy: (
    <>
      <path d="M8,19L4,8q16,-7 32,0l-4,11" fill="none" />
      <g fill="var(--paper)">
        <circle cx="13" cy="17" r="4" />
        <circle cx="27" cy="17" r="4" />
        <circle cx="20" cy="14" r="4" />
        <path d="M5,20h30v15H5z" />
      </g>
      <path d="M20,24v6" fill="none" />
    </>
  ),
  ballista: <path d="M4,20h30M27,13l8,7l-8,7M12,6q-8,14 0,28" fill="none" />,
  vent: <path d="M5,35h30M10,29q-5,-8 0,-16M20,29q-7,-12 0,-24M30,29q-5,-8 0,-16" fill="none" />,
  trapdoor: <path d="M4,10h32v20H4zM20,10v20M14,18v4M26,18v4" fill="var(--paper)" />,
  door: <path d="M9,36V6h22v30zM9,15h22M9,27h22M25,21h1" fill="var(--paper)" />,
  goblin: (
    <>
      <path d="M11,15L2,10l7,14q3,9 11,9t11,-9l7,-14l-9,5q-9,-9 -18,0z" fill="var(--paper)" />
      <path d="M15,19v3M25,19v3M14,27l3,-2l3,2l3,-2l3,2" fill="none" />
    </>
  ),
  imp: (
    <>
      <path d="M12,15L9,4l8,7h6l8,-7l-3,11q3,8 -8,14q-11,-6 -8,-14z" fill="var(--paper)" />
      <path d="M16,18v2M24,18v2M20,29q0,8 8,7l-3,-3" fill="none" />
    </>
  ),
  orc: (
    <>
      <path d="M7,34V18Q7,6 20,6t13,12v16z" fill="var(--paper)" />
      <path d="M11,15l6,3M29,15l-6,3M12,34v-9l4,3h8l4,-3v9" fill="none" />
    </>
  ),
  wizard: (
    <>
      <path d="M4,17q8,1 10,-3L23,2l4,12q3,4 9,3q-6,6 -16,6t-16,-6z" fill="var(--paper)" />
      <path d="M11,22q-1,14 9,15q10,-1 9,-15" fill="var(--paper)" />
      <path d="M16,26v2M24,26v2M20,8l1,3" fill="none" />
    </>
  ),
  necromancer: (
    <>
      <path d="M6,37q0,-33 13,-33t13,33z" fill="var(--paper)" />
      <path d="M12,24q0,-12 7,-12t7,12q-7,6 -14,0zM16,19v2M22,19v2" fill="none" />
      <path d="M36,12v25" fill="none" />
      <circle cx="36" cy="8" r="3" fill="var(--paper)" />
    </>
  ),
  bomber: (
    <>
      <circle cx="18" cy="24" r="12" fill="var(--paper)" />
      <path d="M26,15l6,-7M32,8l5,-3M13,21v3M23,21v3" fill="none" />
    </>
  ),
  trap: <path d="M3,35l5,-14l5,14l5,-14l5,14l5,-14l5,14z" fill="var(--paper)" />,
  scroll: <path d="M9,6h22v28H9zM14,13h12M14,20h12M14,27h7" fill="var(--paper)" />,
  voucher: <path d="M4,12h32v16H4zM12,12v16M17,20h13" fill="var(--paper)" />,
  skeleton: (
    <>
      <path d="M7,17a13,13 0 0 1 26,0q0,7 -6,9v8H13v-8q-6,-2 -6,-9z" fill="var(--paper)" />
      <circle cx="15" cy="18" r="3" fill="currentColor" />
      <circle cx="25" cy="18" r="3" fill="currentColor" />
      <path d="M17,28v6M23,28v6" fill="none" />
    </>
  ),
  frozen: <path d="M20,3v34M5,11l30,18M35,11L5,29" strokeWidth="5" fill="none" />,
  burning: (
    <path
      d="M20,2q14,13 12,24q-2,11 -12,11t-12,-11q0,-7 6,-11q1,6 4,6q5,-7 2,-19z"
      fill="currentColor"
    />
  ),
  resting: (
    <path
      d="M9,4h22M9,36h22M12,4q0,10 8,16q8,-6 8,-16M12,36q0,-10 8,-16q8,6 8,16"
      strokeWidth="4"
      fill="none"
    />
  ),
  kitchen: (
    <path
      d="M6,18h28l-3,16H9zM3,18h34M14,13q-3,-4 0,-8M20,13q-3,-4 0,-8M26,13q-3,-4 0,-8"
      fill="none"
    />
  ),
  arena: <path d="M7,6l22,24M33,6L11,30M24,33l9,-8M7,25l9,8M31,31l4,4M9,31l-4,4" fill="none" />,
  crypt: <path d="M9,36V15a11,11 0 0 1 22,0v21M4,36h32M20,13v14M15,18h10" fill="none" />,
  mine: (
    <>
      <path d="M4,17h32l-5,13H9z" fill="none" />
      <circle cx="13" cy="34" r="3" fill="none" />
      <circle cx="27" cy="34" r="3" fill="none" />
      <path d="M12,12l4,-5l4,5l4,-5l4,5" fill="none" />
    </>
  ),
  workshop: <path d="M8,5h18v9H8zM17,14v22M26,9h7" fill="none" />,
  prison: <path d="M6,6h28v28H6zM13,6v28M20,6v28M27,6v28" fill="none" />,
  altar: <path d="M5,14h30v6H5zM10,20v15h20V20M20,3v7" fill="none" />,
  warrior: (
    <>
      <circle cx="16" cy="10" r="6" fill="currentColor" />
      <path d="M6,36c0,-12 3,-18 10,-18s10,6 10,18z" fill="currentColor" />
      <path d="M33,6v26M28,26h10" fill="none" />
    </>
  ),
  thief: (
    <>
      <path d="M20,3q13,8 13,33H7Q7,11 20,3z" fill="currentColor" />
      <path d="M13,16h14" stroke="var(--paper)" strokeWidth="6" />
      <path d="M17,16h0.1M23,16h0.1" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  cleric: (
    <>
      <circle cx="20" cy="9" r="6" fill="currentColor" />
      <path d="M6,37c0,-14 5,-20 14,-20s14,6 14,20z" fill="currentColor" />
      <path d="M20,20v13M14,26h12" stroke="var(--paper)" strokeWidth="4" />
    </>
  ),
  knight: (
    <>
      <path d="M8,36V17a12,13 0 0 1 24,0v19z" fill="currentColor" />
      <path d="M12,18h16M20,18v13" stroke="var(--paper)" strokeWidth="3" />
    </>
  ),
  champion: (
    <>
      <path d="M9,37V20a11,10 0 0 1 22,0v17z" fill="currentColor" />
      <path d="M9,12L7,2l7,5l6,-6l6,6l7,-5l-2,10z" fill="currentColor" />
      <path d="M12,21h16M20,21v12" stroke="var(--paper)" strokeWidth="3" />
    </>
  ),
  paladin: (
    <>
      <path d="M6,5h28v15q0,11 -14,17q-14,-6 -14,-17z" fill="currentColor" />
      <path d="M20,10v20M12,17h16" stroke="var(--paper)" strokeWidth="4" />
    </>
  ),
  golem: (
    <>
      <path d="M12,4h16v9h9v15h-7v9H10v-9H3V13h9z" fill="currentColor" />
      <path d="M16,9h2M22,9h2M12,22h16" stroke="var(--paper)" strokeWidth="3" />
    </>
  ),
  king: (
    <>
      <path d="M8,37V19h24v18z" fill="currentColor" />
      <path d="M7,15V3l7,6l6,-7l6,7l7,-6v12z" fill="currentColor" />
      <path d="M14,24h3M23,24h3M14,31h12" stroke="var(--paper)" strokeWidth="3" />
    </>
  ),
};

/** Picture of a building, a hero, or something in the mountain. */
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
