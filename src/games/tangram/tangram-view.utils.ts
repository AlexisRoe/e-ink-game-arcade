import type { Point } from "./tangram-shapes.utils";

/** Free space around a figure, in its own units. */
const MARGIN = 0.5;

/** The part of the plane that is shown. */
export interface View {
  /** Left edge. */
  readonly x: number;
  /** Upper edge. */
  readonly y: number;
  /** Width. */
  readonly width: number;
  /** Height. */
  readonly height: number;
}

/** The view that shows all points with a margin. */
export function viewOf(points: readonly Point[]): View {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs) - MARGIN, Math.min(...ys) - MARGIN];

  return { x, y, width: Math.max(...xs) + MARGIN - x, height: Math.max(...ys) + MARGIN - y };
}

/** Text for the `viewBox` of a picture. */
export const viewBox = ({ x, y, width, height }: View): string => `${x} ${y} ${width} ${height}`;

/** Text for the `points` of a polygon. */
export const pointsText = (corners: readonly Point[]): string =>
  corners.map((corner) => corner.join(",")).join(" ");

/** Position on the plane of a tap at `tap` on a picture that is centred in `box`. */
export function tapToPoint(
  view: View,
  box: { left: number; top: number; width: number; height: number },
  [tapX, tapY]: Point,
): Point {
  const scale = Math.min(box.width / view.width, box.height / view.height);

  return [
    view.x + view.width / 2 + (tapX - box.left - box.width / 2) / scale,
    view.y + view.height / 2 + (tapY - box.top - box.height / 2) / scale,
  ];
}
