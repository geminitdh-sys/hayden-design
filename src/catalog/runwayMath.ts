import { itemPlacement, nearestAngle, walkPose, type Pose } from "./corridorMath";
import { SHELVES } from "./data";
import { WINGS } from "./runwayChapters";
import { EXIT_ANGLE, PANORAMA, START_ANGLE, TRACK_LENGTH, WALK_RADIUS, WORK_ARC_SCALE, WORK_END, roomPoint, worldXZ } from "./sanctuaryPath";
export { WINGS, WORK_END, WORK_ARC_SCALE };
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const t = clamp(v); return t*t*(3-2*t); };
const FIRST_ANGLE = itemPlacement(0, 0).angle;
export const workProgress = (shelf: number, item: number) =>
  (FIRST_ANGLE - itemPlacement(shelf, item).angle) * WORK_ARC_SCALE * WALK_RADIUS / TRACK_LENGTH;
// An inside-wall work can precede the first outside-wall work in a gallery.
export const shelfProgress = SHELVES.map((shelf, s) =>
  Math.min(...shelf.items.map((_, i) => workProgress(s, i))));
export const stops = [
  ...SHELVES.flatMap((shelf, s) => shelf.items.map((item, i) => ({ id: item.id, progress: workProgress(s, i) }))),
  ...WINGS.map(wing => ({ id: wing.id, progress: wing.center })),
].sort((a,b) => a.progress-b.progress);
export function closestStop(p: number) {
  return stops.reduce((a,b) => Math.abs(a.progress-p) < Math.abs(b.progress-p) ? a : b);
}
export function nextStop(p: number, direction: number) {
  return direction > 0 ? stops.find(stop => stop.progress > p+.002)?.progress ?? 1
    : [...stops].reverse().find(stop => stop.progress < p-.002)?.progress ?? 0;
}
export function chapterAt(p: number) {
  if (p < WORK_END) return SHELVES[p+.0002 >= shelfProgress[2] ? 2 : p+.0002 >= shelfProgress[1] ? 1 : 0].id;
  if (p < PANORAMA) return "threshold";
  if (p < WINGS[0].center - .015) return "panorama";
  return WINGS.reduce((a,b) => Math.abs(a.center-p) < Math.abs(b.center-p) ? a : b).id;
}
export function dampProgress(current: number, target: number, dt: number) {
  const factor = 1 - Math.exp(-9 * Math.min(dt, 0.05));
  return current + (target-current)*factor;
}
// Ease only the viewing direction and lens, never the distance travelled.
export const lensBlend = (p: number) => smooth((p-WORK_END)/(PANORAMA-WORK_END));
export function runwayPose(progress: number): Pose {
  const p = clamp(progress);
  if (p < WORK_END) {
    const th = START_ANGLE - p*TRACK_LENGTH / WALK_RADIUS;
    const pose = walkPose(th, false);
    // Align with the straight doorway before crossing its sill.
    const align = smooth(1-(WORK_END-p)/.055);
    pose.yaw += (EXIT_ANGLE-th-pose.yaw)*align;
    pose.pitch *= 1-align;
    return pose;
  }
  const [lateral,y,forward] = roomPoint(p);
  const {x,z} = worldXZ(lateral, forward);
  const th = nearestAngle(Math.atan2(z,x), EXIT_ANGLE);
  return {th, r: Math.hypot(x,z), y, yaw: EXIT_ANGLE-th, pitch: 0};
}

