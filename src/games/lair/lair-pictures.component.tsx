import type { ReactNode } from "react";
import type { Content } from "./lair.utils";

/** Everything that has a picture. */
export type PictureName = Exclude<Content, "empty"> | "hero" | "heart" | "blade" | "lock";

/** Pictures on a 40 × 40 area. */
const PICTURES: Readonly<Record<PictureName, ReactNode>> = {
  entrance: <path d="M6,35h7v-7h7v-7h7v-7h7v-7" fill="none" strokeWidth="3" />,
  hero: (
    <>
      <circle cx="20" cy="10" r="6" fill="currentColor" />
      <path d="M9,36c0,-12 4,-18 11,-18s11,6 11,18z" fill="currentColor" />
    </>
  ),
  rat: (
    <>
      <path
        d="M4,28c2,-9 11,-13 19,-11l3,-5l4,6c4,2 6,6 7,10c-5,3 -26,4 -33,0z"
        fill="currentColor"
      />
      <path d="M5,28c-4,5 4,8 10,6" fill="none" />
    </>
  ),
  goblin: (
    <>
      <path d="M12,14L2,9l7,13zM28,14L38,9l-7,13z" fill="currentColor" />
      <path d="M10,17a10,11 0 0 1 20,0c0,9 -5,17 -10,17s-10,-8 -10,-17z" fill="none" />
      <circle cx="16" cy="19" r="1.8" fill="currentColor" />
      <circle cx="24" cy="19" r="1.8" fill="currentColor" />
      <path d="M15,27h10" />
    </>
  ),
  orc: (
    <>
      <path d="M7,14c4,-10 22,-10 26,0l-2,16c-4,6 -18,6 -22,0z" fill="currentColor" />
      <path d="M12,16l6,3M28,16l-6,3" stroke="var(--paper)" />
      <path d="M12,31v-7l4,7zM28,31v-7l-4,7z" fill="var(--paper)" stroke="none" />
    </>
  ),
  ogre: (
    <>
      <path d="M4,36c0,-14 4,-19 10,-20a7,8 0 0 1 12,0c6,1 10,6 10,20z" fill="currentColor" />
      <path d="M16,12h2M22,12h2" stroke="var(--paper)" strokeWidth="3" />
      <path d="M34,20l3,-15" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  dragon: (
    <>
      <path
        d="M6,37c-4,-12 0,-22 9,-25l-3,-9l9,6l6,-7l2,9c6,2 9,7 10,13l-13,2l9,4c-4,6 -12,5 -16,2c-3,0 -4,3 -2,5z"
        fill="currentColor"
      />
      <circle cx="26" cy="16" r="2" fill="var(--paper)" stroke="none" />
    </>
  ),
  sword: <path d="M20,3l4,5v17h-8v-17zM11,26h18M20,26v10M16,36h8" fill="none" />,
  shield: (
    <path
      d="M7,7c8,1 10,-1 13,-3c3,2 5,4 13,3c1,14 -3,24 -13,29c-10,-5 -14,-15 -13,-29z M20,5v30M7,17h26"
      fill="none"
    />
  ),
  potion: (
    <>
      <path
        d="M16,4h8M17,4v10c-8,3 -10,8 -10,13c0,6 5,9 13,9s13,-3 13,-9c0,-5 -2,-10 -10,-13v-10"
        fill="none"
      />
      <path d="M9,25h22c1,7 -4,9 -11,9s-12,-2 -11,-9z" fill="currentColor" />
    </>
  ),
  key: (
    <>
      <circle cx="12" cy="20" r="8" fill="none" strokeWidth="3" />
      <path d="M20,20h17v7M30,20v6" fill="none" strokeWidth="3" />
    </>
  ),
  shrine: <path d="M4,14L20,4l16,10zM8,14v18M16,14v18M24,14v18M32,14v18M4,35h32" fill="none" />,
  heart: (
    <path
      d="M20,35C6,25 3,18 4,13c2,-8 12,-9 16,-1c4,-8 14,-7 16,1c1,5 -2,12 -16,22z"
      fill="currentColor"
    />
  ),
  blade: <path d="M34,4l-3,11l-14,14l-7,-7l14,-14zM8,20l12,12M12,28l-7,7" fill="currentColor" />,
  lock: (
    <>
      <path d="M7,18h26v18h-26z" fill="currentColor" />
      <path d="M12,18v-6a8,8 0 0 1 16,0v6" fill="none" strokeWidth="4" />
    </>
  ),
};

/** Picture of a room's content or a value. */
export function Picture({ name }: { name: PictureName }) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    >
      {PICTURES[name]}
    </svg>
  );
}
