import { type GridSize, ORTHOGONAL, stepFrom } from "@/utils/grid.utils";
import { type Beam, KINDS, type Kind } from "./beamline.utils";

/** Distance from the middle line per kind, where different kinds share a way. */
const OFFSETS: Readonly<Record<Kind, number>> = { white: 0, solid: 7, dashed: -7, dotted: 12 };

/** All light of one kind as one path. */
export interface LightLine {
  /** Kind of light. */
  readonly kind: Kind;
  /** Path data. */
  readonly d: string;
}

/**
 * Paths of the light on cells of the given width. Light runs from middle to middle, and
 * ends at the edge of a cell that stops it. Kinds that share a way are drawn side by side.
 */
export function lightLines(
  size: GridSize,
  beams: readonly Beam[],
  stops: ReadonlySet<number>,
  width: number,
): LightLine[] {
  /** One name for a stretch, from whichever side the light comes. */
  const wayOf = ({ cell, dir }: Beam): string => {
    const next = stepFrom(size, cell, ORTHOGONAL[dir] ?? [0, 0]);

    return next !== null && next < cell
      ? `${next} ${(dir + 2) % ORTHOGONAL.length}`
      : `${cell} ${dir}`;
  };
  const kindsOn = new Map<string, Set<Kind>>();

  for (const beam of beams) {
    const way = wayOf(beam);
    kindsOn.set(way, (kindsOn.get(way) ?? new Set()).add(beam.kind));
  }

  return KINDS.flatMap((kind) => {
    const d = beams
      .filter((beam) => beam.kind === kind)
      .map((beam) => {
        const [dx, dy] = ORTHOGONAL[beam.dir] ?? [0, 0];
        const next = stepFrom(size, beam.cell, [dx, dy]);
        const length = next === null || stops.has(next) ? width / 2 : width;
        const isShared = (kindsOn.get(wayOf(beam))?.size ?? 0) > 1;
        const aside = isShared ? OFFSETS[kind] : 0;
        const x = ((beam.cell % size.cols) + 0.5) * width + Math.abs(dy) * aside;
        const y = (Math.floor(beam.cell / size.cols) + 0.5) * width + Math.abs(dx) * aside;

        return `M${x},${y}l${dx * length},${dy * length}`;
      })
      .join("");

    return d ? [{ kind, d }] : [];
  });
}
