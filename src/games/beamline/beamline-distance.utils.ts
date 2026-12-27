import { cellCount, ORTHOGONAL, range, stepFrom } from "@/utils/grid.utils";
import {
  type BeamlinePuzzle,
  beamKey,
  KINDS,
  meet,
  PIECES,
  partOf,
  SIZES,
  throughPortal,
} from "./beamline.utils";

/** More parts than any stock has: light can never get there. */
const NEVER = 255;

/**
 * Fewest parts of the stock that light needs on its way to a detector, per detector and beam
 * (by `beamKey`). The solver leaves out every branch that has fewer parts left.
 */
export function partsNeeded(puzzle: BeamlinePuzzle): Uint8Array[] {
  const size = SIZES[puzzle.size];
  const stops = new Set([
    ...puzzle.walls,
    ...puzzle.darks,
    ...puzzle.sources.map(({ cell }) => cell),
  ]);
  const wanted = new Map(puzzle.detectors.map((detector) => [detector.cell, detector]));
  const fixed = new Map(puzzle.fixed.map(({ cell, piece }) => [cell, piece]));
  const parts = new Set(puzzle.solution.map(({ piece }) => partOf(piece)));
  const stock = PIECES.filter((piece) => parts.has(partOf(piece)));
  const count = cellCount(size) * ORTHOGONAL.length * KINDS.length;
  /** Beams that lead to a beam, without and with one more part. */
  const free: number[][] = range(count).map(() => []);
  const paid: number[][] = range(count).map(() => []);
  /** Beams that shine right into each detector. */
  const last = new Map<number, number[]>(puzzle.detectors.map(({ cell }) => [cell, []]));

  for (const from of range(cellCount(size))) {
    for (const dir of ORTHOGONAL.keys()) {
      const cell = stepFrom(size, from, ORTHOGONAL[dir] ?? [0, 0]);

      if (cell === null || stops.has(cell)) continue;

      const detector = wanted.get(cell);
      const exit = throughPortal(puzzle.portals, cell);

      for (const kind of KINDS) {
        const key = beamKey({ cell: from, dir, kind });

        if (detector) {
          if (detector.kind === kind) last.get(cell)?.push(key);

          continue;
        }

        const next = { cell: exit, dir, kind };
        const piece = fixed.get(cell);

        for (const beam of piece ? meet(piece, next) : [next]) free[beamKey(beam)]?.push(key);

        if (piece || puzzle.portals.includes(cell)) continue;

        for (const one of stock) for (const beam of meet(one, next)) paid[beamKey(beam)]?.push(key);
      }
    }
  }

  return puzzle.detectors.map(({ cell }) => {
    const needed = new Uint8Array(count).fill(NEVER);
    let now = last.get(cell) ?? [];

    // Backwards from the detector: first everything that needs no part, then one, and so on.
    for (let parts = 0; now.length > 0; parts++) {
      const later: number[] = [];

      for (let key = now.pop(); key !== undefined; key = now.pop()) {
        if ((needed[key] ?? 0) <= parts) continue;

        needed[key] = parts;
        now.push(...(free[key] ?? []));
        later.push(...(paid[key] ?? []));
      }

      now = later;
    }

    return needed;
  });
}
