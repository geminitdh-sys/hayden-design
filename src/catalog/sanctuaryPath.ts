// Distances are in metres. Local +x runs along the end wall, +s leads into it.
import { itemPlacement } from "./corridorMath";

export const WORK_ARC_SCALE = .65;
export const WALK_RADIUS = 15.6;
export const START_ANGLE = itemPlacement(0, 0).angle * WORK_ARC_SCALE + .43;
export const EXIT_ANGLE = -4.18;
export const ROOM = {
  width: 29, height: 7.4, depth: 34, entrance: 9.5,
  backingWidth: 16.1, backingHeight: 3.95, boardWidth: 4.82, boardHeight: 3.14,
  centerY: 3.65, boardDepth: 33.83, spacing: 5.23, readingDistance: 5.2,
} as const;
export const worldXZ = (x: number, s: number) => ({
  x: (WALK_RADIUS + x) * Math.cos(EXIT_ANGLE) + s * Math.sin(EXIT_ANGLE),
  z: (WALK_RADIUS + x) * Math.sin(EXIT_ANGLE) - s * Math.cos(EXIT_ANGLE),
});

type Point = readonly [x: number, y: number, s: number];
// Arc-length lookup only parameterizes distance. It never eases at a chapter.
function cubic(a: Point, b: Point, c: Point, d: Point) {
  const point = (t: number): Point => {
    const r = 1 - t;
    const at = (i: number) => r*r*r*a[i] + 3*r*r*t*b[i] + 3*r*t*t*c[i] + t*t*t*d[i];
    return [at(0), at(1), at(2)];
  };
  // Match the analytical inverse speed at each sample. Cubic Hermite inversion
  // preserves the unit tangent on both sides of every lookup-table boundary.
  const inverseSpeed = (t: number) => {
    const r = 1-t;
    const derivative = (i: number) => 3*(r*r*(b[i]-a[i])+2*r*t*(c[i]-b[i])+t*t*(d[i]-c[i]));
    return 1/Math.hypot(derivative(0),derivative(1),derivative(2));
  };
  const divisions = 512, lengths = [0], slopes = [inverseSpeed(0)];
  let prev = a;
  for (let i = 1; i <= divisions; i++) {
    const next = point(i / divisions);
    lengths.push(lengths[i-1] + Math.hypot(next[0]-prev[0], next[1]-prev[1], next[2]-prev[2]));
    slopes.push(inverseSpeed(i/divisions));
    prev = next;
  }
  return { length: lengths[divisions], atDistance(distance: number) {
    let lo = 0, hi = divisions;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (lengths[mid] < distance) lo = mid; else hi = mid;
    }
    const span = lengths[hi]-lengths[lo];
    const u = (distance-lengths[lo])/span;
    const t = lo/divisions + u*u*(3-2*u)/divisions
      + span*u*(1-u)*((1-u)*slopes[lo]-u*slopes[hi]);
    return point(t);
  }};
}
const eye = ROOM.centerY, focusS = ROOM.boardDepth - ROOM.readingDistance;
const threshold = cubic([0,2.45,0], [0,2.45,4], [0,eye,8], [0,eye,12]);
const approach = cubic([0,eye,12], [0,eye,18], [-9.5,eye,focusS], [-ROOM.spacing,eye,focusS]);
const arcLength = WALK_RADIUS * (START_ANGLE - EXIT_ANGLE);
const readingStart = arcLength + threshold.length + approach.length;
export const TRACK_LENGTH = readingStart + 2 * ROOM.spacing;
export const WORK_END = arcLength / TRACK_LENGTH;
export const PANORAMA = (arcLength + threshold.length) / TRACK_LENGTH;
export const READING_CENTERS = [readingStart / TRACK_LENGTH, 1 - ROOM.spacing / TRACK_LENGTH, 1] as const;
export function roomPoint(progress: number): Point {
  const distance = Math.max(0, progress * TRACK_LENGTH - arcLength);
  if (distance <= threshold.length) return threshold.atDistance(distance);
  if (distance < threshold.length + approach.length) return approach.atDistance(distance - threshold.length);
  return [-ROOM.spacing + progress * TRACK_LENGTH - readingStart, eye, focusS];
}
export function sanctuaryFov(aspect: number, gallery: number) {
  // Fit both the whole front elevation at the reveal and one framed DOM panel at reading distance.
  const halfHeight = Math.max(ROOM.boardHeight / (.62 * ROOM.readingDistance),
    ROOM.boardWidth / (.60 * aspect * ROOM.readingDistance),
    ROOM.width / (.94 * aspect * (ROOM.depth - 12))) / 2;
  return Math.max(gallery, 2 * Math.atan(halfHeight) * 180 / Math.PI);
}

