import type { Point } from "./tangram-shapes.utils";

/** Free space around everything that is shown, in units of a figure. */
const MARGIN = 0.4;

/** A rectangle on the plane. */
export interface Bounds {
  /** Left edge. */
  readonly x: number;
  /** Upper edge. */
  readonly y: number;
  /** Width. */
  readonly width: number;
  /** Height. */
  readonly height: number;
}

/** The smallest rectangle around all points. */
export function boundsOf(points: readonly Point[]): Bounds {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];

  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** The part of the plane that shows all points with a margin. */
export function viewOf(points: readonly Point[]): Bounds {
  const { x, y, width, height } = boundsOf(points);

  return {
    x: x - MARGIN,
    y: y - MARGIN,
    width: width + 2 * MARGIN,
    height: height + 2 * MARGIN,
  };
}

/** Text for the `viewBox` of a picture. */
export const viewBox = ({ x, y, width, height }: Bounds): string => `${x} ${y} ${width} ${height}`;

/** Text for the `points` of a polygon. */
export const pointsText = (corners: readonly Point[]): string =>
  corners.map((corner) => corner.join(",")).join(" ");

/** Position on the plane of a tap at `tap` on a picture that is centred in `box`. */
export function tapToPoint(
  view: Bounds,
  box: { left: number; top: number; width: number; height: number },
  [tapX, tapY]: Point,
): Point {
  const scale = Math.min(box.width / view.width, box.height / view.height);

  return [
    view.x + view.width / 2 + (tapX - box.left - box.width / 2) / scale,
    view.y + view.height / 2 + (tapY - box.top - box.height / 2) / scale,
  ];
}

/** The nearest point within the view, so that no piece gets lost beside it. */
export const keepInView = ({ x, y, width, height }: Bounds, point: Point): Point => [
  Math.min(Math.max(point[0], x + 1), x + width - 1),
  Math.min(Math.max(point[1], y + 1), y + height - 1),
];
