import type { ReactNode } from "react";
import { type Kind, ORTHOGONAL_ANGLE, type Piece } from "./beamline.utils";

/** Width and height of a cell in the pictures. */
export const CELL = 40;

/** Props of {@link LightPath}. */
interface LightPathProps {
  /** Kind of light. */
  kind: Kind;
  /** Path data. */
  d: string;
}

/** Light along a path: white is a double line, the others are solid, dashed and dotted. */
export function LightPath({ kind, d }: LightPathProps) {
  if (kind === "white") {
    return (
      <>
        <path d={d} stroke="var(--light, var(--ink))" strokeWidth="7" strokeLinecap="square" />
        <path d={d} stroke="var(--gap, var(--paper))" strokeWidth="2.6" strokeLinecap="square" />
      </>
    );
  }

  return <path d={d} className={`light ${kind}`} stroke="var(--light, var(--ink))" />;
}

/** A diamond with the only line that it lets through. */
function FilterShape({ kind }: { kind: Kind }) {
  return (
    <>
      <path d="M20,3L37,20L20,37L3,20z" fill="var(--paper)" strokeWidth="3" />
      <LightPath kind={kind} d="M10,20H30" />
    </>
  );
}

/** Pictures of the parts. */
const PIECE_PICTURES: Readonly<Record<Piece, ReactNode>> = {
  "mirror-up": <path d="M6,34L34,6" strokeWidth="6" />,
  "mirror-down": <path d="M6,6L34,34" strokeWidth="6" />,
  "splitter-up": <path d="M4,32L32,4M8,36L36,8" strokeWidth="2.5" />,
  "splitter-down": <path d="M8,4L36,32M4,8L32,36" strokeWidth="2.5" />,
  "filter-solid": <FilterShape kind="solid" />,
  "filter-dashed": <FilterShape kind="dashed" />,
  "filter-dotted": <FilterShape kind="dotted" />,
  prism: <path d="M20,6L35,33H5z" fill="var(--paper)" strokeWidth="3.5" strokeLinejoin="round" />,
};

/** Props of {@link Picture}. */
interface PictureProps {
  /** The drawing. */
  children: ReactNode;
  /** Extra class. */
  className?: string | undefined;
}

/** A picture the size of a cell. */
export function Picture({ children, className }: PictureProps) {
  return (
    <svg
      viewBox={`0 0 ${CELL} ${CELL}`}
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      {children}
    </svg>
  );
}

/** A part of the player, or one that stands there from the start and has marked corners. */
export function PiecePicture({ piece, isFixed = false }: { piece: Piece; isFixed?: boolean }) {
  return (
    <Picture>
      {PIECE_PICTURES[piece]}
      {isFixed && <path d="M2,10V2H10M30,2H38V10M38,30V38H30M10,38H2V30" strokeWidth="2.5" />}
    </Picture>
  );
}

/** A lamp with an arrow where it shines. */
export function SourcePicture({ dir }: { dir: number }) {
  return (
    <Picture>
      <g transform={`rotate(${dir * ORTHOGONAL_ANGLE} 20 20)`}>
        <circle cx="20" cy="22" r="14" fill="currentColor" />
        <path d="M20,1l7,9h-14z" fill="currentColor" stroke="none" />
        <path d="M20,30V16M14,21l6,-6l6,6" stroke="var(--paper)" strokeWidth="3" />
      </g>
    </Picture>
  );
}

/** A detector with the line it needs; it turns black when it gets it. */
export function DetectorPicture({ kind, isReached }: { kind: Kind; isReached: boolean }) {
  return (
    <Picture className={isReached ? "reached" : undefined}>
      <circle
        cx="20"
        cy="20"
        r="16"
        stroke="var(--ink)"
        fill="var(--gap, var(--paper))"
        strokeWidth="2.5"
      />
      <LightPath kind={kind} d="M10,20H30" />
    </Picture>
  );
}

/** A dark sensor: a crossed square, inverted when light touches it. */
export function DarkPicture({ isTouched }: { isTouched: boolean }) {
  return (
    <Picture>
      <path
        d="M6,6H34V34H6z"
        fill={isTouched ? "var(--ink)" : "var(--paper)"}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M12,12L28,28M28,12L12,28"
        stroke={isTouched ? "var(--paper)" : "var(--ink)"}
        strokeWidth="3"
      />
    </Picture>
  );
}

/** One end of a pair of portals. */
export function PortalPicture() {
  return (
    <Picture>
      <circle cx="20" cy="20" r="16" strokeWidth="2.5" />
      <circle cx="20" cy="20" r="10" strokeWidth="2.5" strokeDasharray="5 3" />
    </Picture>
  );
}
