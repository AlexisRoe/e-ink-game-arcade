/** Props of {@link Disc}. */
interface DiscProps {
  /** Black is 1, white is 2. */
  side: 1 | 2;
  /** A dot in the middle, for discs that just changed. */
  isMarked?: boolean;
}

/** Colours that stay black and white in both themes; the outline keeps both visible. */
const COLOURS = { 1: ["#000", "#fff"], 2: ["#fff", "#000"] } as const;

/** A black or white disc for two-player board games. */
export function Disc({ side, isMarked = false }: DiscProps) {
  const [fill, mark] = COLOURS[side];

  return (
    <svg className="disc" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="16" fill={fill} stroke="var(--ink)" strokeWidth="2.5" />
      {isMarked && <circle cx="20" cy="20" r="4" fill={mark} />}
    </svg>
  );
}
