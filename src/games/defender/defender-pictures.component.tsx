import type { ReactNode } from "react";
import type { FoeKind } from "./defender.constants";

/** Everything that has a picture. */
export type PictureName = FoeKind | "ship" | "person" | "mine" | "shot" | "blast";

/** Pictures on a 40 × 40 area. The ship flies to the right. */
const PICTURES: Readonly<Record<PictureName, ReactNode>> = {
  ship: (
    <>
      <path d="M2,10h7l7,7h11l11,5v3H8l-5,-5z" fill="var(--ink)" />
      <path d="M12,29h14" strokeWidth="4" />
    </>
  ),
  lander: (
    <>
      <path d="M9,17a11,11 0 0 1 22,0v5H9z" fill="var(--ink)" />
      <path d="M12,22L6,34M20,22v12M28,22l6,12" fill="none" />
      <circle cx="20" cy="15" r="3" fill="var(--paper)" stroke="none" />
    </>
  ),
  mutant: (
    <>
      <path d="M8,22V12l5,4l3,-8l4,6l4,-6l3,8l5,-4v10z" fill="var(--ink)" />
      <path d="M11,22l-6,5l5,8M20,22v13M29,22l6,5l-5,8" fill="none" />
      <path d="M14,18h4M22,18h4" stroke="var(--paper)" strokeWidth="3" />
    </>
  ),
  bomber: (
    <>
      <path d="M6,8h28v24H6z" fill="var(--paper)" />
      <path d="M13,15h14v10H13z" fill="var(--ink)" />
      <path d="M6,20H1M39,20h-5" />
    </>
  ),
  pod: (
    <>
      <circle cx="20" cy="20" r="13" fill="var(--paper)" />
      <path d="M20,3v8M20,29v8M3,20h8M29,20h8" />
      <circle cx="20" cy="20" r="6" fill="var(--ink)" />
    </>
  ),
  swarmer: <path d="M20,11l9,9l-9,9l-9,-9z" fill="var(--ink)" />,
  baiter: (
    <>
      <path d="M2,20l9,-7h18l9,7l-9,7H11z" fill="var(--paper)" />
      <path d="M12,20h16" strokeWidth="4" strokeDasharray="4 2" />
    </>
  ),
  person: (
    <>
      <circle cx="20" cy="17" r="4" fill="var(--ink)" />
      <path d="M20,21v9M13,25h14M20,30l-5,9M20,30l5,9" fill="none" />
    </>
  ),
  mine: <path d="M13,13l14,14M27,13l-14,14M20,10v20M10,20h20" fill="none" />,
  shot: <circle cx="20" cy="20" r="5" fill="var(--ink)" />,
  blast: (
    <path
      d="M20,2l4,10l11,-6l-6,11l10,3l-10,4l6,11l-11,-6l-4,10l-4,-10l-11,6l6,-11l-10,-4l10,-3l-6,-11l11,6z"
      fill="var(--paper)"
    />
  ),
};

/** Picture of a ship, an enemy, a person or a shot, in the ink of the theme. */
export function Picture({ name }: { name: PictureName }) {
  return (
    <g stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round">
      {PICTURES[name]}
    </g>
  );
}
