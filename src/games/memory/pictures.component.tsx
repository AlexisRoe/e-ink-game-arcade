import type { ReactNode } from "react";

/** Pictures on a 40 × 40 area, chosen to differ clearly in outline and filling. */
export const PICTURES: readonly { readonly name: string; readonly art: ReactNode }[] = [
  {
    name: "sun",
    art: (
      <>
        <circle cx="20" cy="20" r="7" />
        <path d="M20,3v6M20,31v6M3,20h6M31,20h6M8,8l4,4M28,28l4,4M32,8l-4,4M12,28l-4,4" />
      </>
    ),
  },
  {
    name: "moon",
    art: <path d="M27,5a16,16 0 1 0 8,23a13,13 0 0 1 -8,-23z" fill="currentColor" />,
  },
  {
    name: "star",
    art: <path d="M20,4l5,11l12,1l-9,8l3,12l-11,-6l-11,6l3,-12l-9,-8l12,-1z" fill="currentColor" />,
  },
  { name: "heart", art: <path d="M20,35c-26,-18 -12,-36 0,-23c12,-13 26,5 0,23z" /> },
  { name: "house", art: <path d="M4,20l16,-15l16,15M9,17v18h22v-18M17,35v-10h6v10" /> },
  {
    name: "tree",
    art: <path d="M20,3l12,14h-6l8,11h-28l8,-11h-6zM17,28h6v8h-6z" fill="currentColor" />,
  },
  { name: "boat", art: <path d="M4,26h32l-6,9h-20zM19,4v18h-13zM23,10l10,12h-10z" /> },
  {
    name: "key",
    art: (
      <>
        <circle cx="11" cy="20" r="7" />
        <path d="M18,20h19M31,20v8M25,20v6" />
      </>
    ),
  },
  {
    name: "cup",
    art: (
      <path d="M7,10h20v14a8,8 0 0 1 -8,8h-4a8,8 0 0 1 -8,-8zM27,14h3a4,4 0 0 1 0,10h-3M5,36h24" />
    ),
  },
  {
    name: "fish",
    art: (
      <>
        <path d="M4,20c8,-14 20,-12 25,0c-5,12 -17,14 -25,0zM28,20l8,-8v16z" fill="currentColor" />
      </>
    ),
  },
  {
    name: "umbrella",
    art: (
      <>
        <path d="M4,20a16,16 0 0 1 32,0z" fill="currentColor" />
        <path d="M20,20v12a4,4 0 0 1 -8,0" />
      </>
    ),
  },
  { name: "drop", art: <path d="M20,4c9,13 12,17 12,22a12,12 0 0 1 -24,0c0,-5 3,-9 12,-22z" /> },
  {
    name: "bell",
    art: (
      <>
        <path d="M6,30c5,-5 3,-20 14,-22c11,2 9,17 14,22z" fill="currentColor" />
        <path d="M20,8v-4M16,35h8" />
      </>
    ),
  },
  {
    name: "dice",
    art: (
      <>
        <rect x="6" y="6" width="28" height="28" rx="4" />
        <path
          d="M13,13h.1M27,13h.1M20,20h.1M13,27h.1M27,27h.1"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </>
    ),
  },
  { name: "lightning", art: <path d="M23,3l-15,20h10l-3,14l17,-21h-11z" fill="currentColor" /> },
];
