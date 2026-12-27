import { range } from "@/utils/grid.utils";

/** The seven pieces: two large triangles, a medium one, two small ones, a square and a parallelogram. */
export const PIECES = [
  "large",
  "large",
  "medium",
  "small",
  "small",
  "square",
  "parallelogram",
] as const;

/** Form of a piece. */
export type Shape = (typeof PIECES)[number];

/** Turns by 45° until a piece is back where it was. */
export const TURNS = 8;

/**
 * An exact point: x = a + b√2 and y = c + d√2. With whole numbers only, any number of turns
 * by 45° stays exact.
 */
export type Exact = readonly [a: number, b: number, c: number, d: number];

/** A point on the plane, y downwards. */
export type Point = readonly [x: number, y: number];

/** Where and how a piece lies. */
export interface Pose {
  /** Turns by 45° clockwise. */
  readonly turn: number;
  /** Lies on its back; only makes a difference for the parallelogram. */
  readonly isFlipped: boolean;
  /** Position of its first corner. */
  readonly at: Exact;
}

/** An edge: its direction in turns, its length, and whether the length is multiplied by √2. */
type Edge = readonly [direction: number, length: 2 | 4, isDiagonal: boolean];

/** Edges from the first corner on; the last one closes the shape and is left out. */
const EDGES: Readonly<Record<Shape, readonly Edge[]>> = {
  large: [
    [0, 4, false],
    [3, 4, true],
  ],
  medium: [
    [0, 2, true],
    [3, 4, false],
  ],
  small: [
    [0, 2, false],
    [3, 2, true],
  ],
  square: [
    [0, 2, false],
    [2, 2, false],
    [4, 2, false],
  ],
  parallelogram: [
    [0, 2, true],
    [1, 2, false],
    [4, 2, true],
  ],
};

/** Signs of x and y per direction; right is 0 and down is 2. */
const SIGNS: readonly Point[] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

/** Areas and distances below this count as nothing. */
const TOLERANCE = 1e-6;

/** Sum of two exact points. */
export const add = (p: Exact, q: Exact): Exact => [
  p[0] + q[0],
  p[1] + q[1],
  p[2] + q[2],
  p[3] + q[3],
];

/** Difference of two exact points. */
const subtract = (p: Exact, q: Exact): Exact => [
  p[0] - q[0],
  p[1] - q[1],
  p[2] - q[2],
  p[3] - q[3],
];

/** An edge as an exact vector. */
export function vector(direction: number, length: number, isDiagonal: boolean): Exact {
  const [x, y] = SIGNS[((direction % TURNS) + TURNS) % TURNS] ?? [0, 0];

  if (direction % 2 === 0) {
    return isDiagonal ? [0, x * length, 0, y * length] : [x * length, 0, y * length, 0];
  }

  return isDiagonal ? [x * length, 0, y * length, 0] : [0, (x * length) / 2, 0, (y * length) / 2];
}

/** The exact corners of a piece. */
export function exactCorners(shape: Shape, { turn, isFlipped, at }: Pose): Exact[] {
  const corners = [at];

  for (const [direction, length, isDiagonal] of EDGES[shape]) {
    const turned = turn + (isFlipped ? -direction : direction);
    corners.push(add(corners.at(-1) ?? at, vector(turned, length, isDiagonal)));
  }

  return corners;
}

/** An exact point in numbers to draw and measure with. */
export const toPoint = ([a, b, c, d]: Exact): Point => [a + b * Math.SQRT2, c + d * Math.SQRT2];

/** Multiples of √2 that are tried to come close to any number. */
const ROOTS = [0, 1, -1, 2, -2] as const;

/** The number a + b√2 with small whole numbers that is close to `value`. */
function nearestSum(value: number): readonly [a: number, b: number] {
  const sums = ROOTS.map((b) => [Math.round(value - b * Math.SQRT2), b] as const);
  const away = ([a, b]: readonly [number, number]) => Math.abs(a + b * Math.SQRT2 - value);

  return sums.reduce((best, sum) => (away(sum) < away(best) ? sum : best));
}

/** An exact point close to any point: near enough for a piece that lies freely. */
export const toExact = ([x, y]: Point): Exact => [...nearestSum(x), ...nearestSum(y)];

/** The corners of a piece, always clockwise. */
export function cornersOf(shape: Shape, pose: Pose): Point[] {
  const corners = exactCorners(shape, pose).map(toPoint);

  return pose.isFlipped ? corners.toReversed() : corners;
}

/** Twice the signed area of a triangle: positive when `p` lies to the right of the way from a to b. */
const side = (a: Point, b: Point, p: Point): number =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** Area of a polygon with clockwise corners. */
export const areaOf = (corners: readonly Point[]): number =>
  corners.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = corners[(index + 1) % corners.length] as Point;

    return sum + (x * nextY - nextX * y) / 2;
  }, 0);

/** Area that two convex polygons share; one is cut along every edge of the other. */
export function sharedArea(one: readonly Point[], other: readonly Point[]): number {
  let rest = [...one];

  other.forEach((a, index) => {
    const b = other[(index + 1) % other.length] as Point;
    const cut: Point[] = [];

    rest.forEach((p, i) => {
      const q = rest[(i + 1) % rest.length] as Point;
      const [fromP, fromQ] = [side(a, b, p), side(a, b, q)];

      if (fromP >= 0) cut.push(p);

      if (fromP * fromQ < 0) {
        const share = fromP / (fromP - fromQ);
        cut.push([p[0] + (q[0] - p[0]) * share, p[1] + (q[1] - p[1]) * share]);
      }
    });
    rest = cut;
  });

  return areaOf(rest);
}

/** True when two pieces cover some of the same ground. */
export const isOverlapping = (one: readonly Point[], other: readonly Point[]): boolean =>
  sharedArea(one, other) > TOLERANCE;

/** True when a polygon lies completely on ground that is made of others without overlaps. */
export const isInside = (corners: readonly Point[], ground: readonly (readonly Point[])[]) =>
  ground.reduce((sum, part) => sum + sharedArea(corners, part), 0) > areaOf(corners) - TOLERANCE;

/** True when a point lies in a polygon or on its edge. */
export const isHit = (corners: readonly Point[], point: Point): boolean =>
  corners.every(
    (corner, index) =>
      side(corner, corners[(index + 1) % corners.length] as Point, point) >= -TOLERANCE,
  );

/** Middle of the corners. */
export const middleOf = (corners: readonly Point[]): Point => [
  corners.reduce((sum, [x]) => sum + x, 0) / corners.length,
  corners.reduce((sum, [, y]) => sum + y, 0) / corners.length,
];

/** Distance between two points. */
export const distance = (p: Point, q: Point): number => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Angle that a polygon fills around a point: a half turn on an edge, and a full one within. */
function angleAt(corners: readonly Point[], point: Point): number {
  if (!isHit(corners, point)) return 0;

  const index = corners.findIndex((corner) => distance(corner, point) < TOLERANCE);

  if (index < 0) return Math.PI;

  const before = corners.at(index - 1) as Point;
  const after = corners[(index + 1) % corners.length] as Point;
  const cosine =
    ((before[0] - point[0]) * (after[0] - point[0]) +
      (before[1] - point[1]) * (after[1] - point[1])) /
    (distance(before, point) * distance(after, point));

  return Math.acos(cosine);
}

/** True where the outline of the ground has a corner, so that nothing hidden is given away. */
export function isOutlineCorner(point: Point, ground: readonly (readonly Point[])[]): boolean {
  const angle = ground.reduce((sum, corners) => sum + angleAt(corners, point), 0);

  return Math.abs(Math.sin(angle)) > TOLERANCE;
}

/** Every pose in which a corner of the piece meets one of the points. */
export function posesAt(
  shape: Shape,
  turn: number,
  isFlipped: boolean,
  points: readonly Exact[],
): Pose[] {
  const offsets = exactCorners(shape, { turn, isFlipped, at: [0, 0, 0, 0] });
  const places = new Map<string, Exact>();

  for (const point of points) {
    for (const offset of offsets) {
      const at = subtract(point, offset);
      places.set(at.join(" "), at);
    }
  }

  return [...places.values()].map((at) => ({ turn, isFlipped, at }));
}

/** Numbers of all pieces. */
export const PIECE_NUMBERS = range(PIECES.length);
