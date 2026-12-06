import type { ShelfId } from "./data";

export const TAU = Math.PI * 2;
export const RADIUS = 18;
export const INNER_RADIUS = 12.2;
export const WALL_HEIGHT = 6.2;
export const ART_HEIGHT = 2.35;
export const OUTER_SLOTS = 15;
export const INNER_SLOTS = 10;
export const WALK_STEP = TAU / OUTER_SLOTS;
export const SHELF_ARC = TAU / 3;
export const WALK_TIME_CONSTANT = .36;
export const GLIDE_SECONDS = .95;
export const SMALL_SCREEN_QUERY = "(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)";

export type Pose = { th: number; r: number; yaw: number; y: number; pitch: number };
export type WallSide = "outer" | "inner";
export const shelfIds: ShelfId[] = ["uiux", "product", "video"];
export const modulo = (value: number, period = TAU) => ((value % period) + period) % period;

export function nearestAngle(angle: number, reference: number) {
  return reference + modulo(angle - reference + Math.PI) - Math.PI;
}

export function walkOffset(portrait: boolean) {
  return .14 + (portrait ? .9 * WALK_STEP : 0);
}

export function walkPose(th: number, portrait: boolean): Pose {
  return { th, r: portrait ? 15.4 : 15.6, yaw: portrait ? -.42 : -.30, y: portrait ? 1.90 : 2.45, pitch: portrait ? -.10 : -.12 };
}

export function focusPose(th: number, side: WallSide, portrait: boolean): Pose {
  const distance = portrait ? 6.0 : 5.05;
  return {
    th,
    r: side === "outer" ? RADIUS - distance : INNER_RADIUS + distance,
    yaw: side === "outer" ? Math.PI / 2 : -Math.PI / 2,
    y: ART_HEIGHT - (portrait ? 1.05 : .52),
    pitch: 0,
  };
}

/** The requested 6 m portrait dolly crosses the 5.8 m corridor by 0.2 m.
 * Gently clip the opposite wall's projecting signs as the camera approaches it.
 * Single-sided room walls already cull their backs; the selected work stays >5 m away.
 */
export function cameraNearPlane(radius: number) {
  const clearance = Math.min(radius - INNER_RADIUS, RADIUS - radius);
  const t = Math.max(0, Math.min(1, (.9 - clearance) / 1.05));
  return .05 + 1.15 * t * t * (3 - 2 * t);
}

export function galleryFov(aspect: number, maxPanelWidth: number) {
  if (aspect >= 1) return 56;
  // Keep the enlarged art and the left wing inside even a tall, 320 px screen.
  const fitted = 2 * Math.atan((maxPanelWidth + .4) * 1.06 / (2 * 5.85 * aspect)) * 180 / Math.PI;
  return Math.max(70, fitted);
}

export function shelfAtAngle(th: number, offset: number): ShelfId {
  return shelfIds[Math.floor(modulo(offset - th + 1e-8) / SHELF_ARC) % 3];
}

export function shelfStart(id: ShelfId, offset: number) {
  return -shelfIds.indexOf(id) * SHELF_ARC + offset;
}

export function nextWalkAngle(target: number, offset: number, direction: 1 | -1) {
  return (Math.round((target - offset) / WALK_STEP) - direction) * WALK_STEP + offset;
}

export function dampAngle(value: number, target: number, dt: number) {
  return value + (target - value) * (1 - Math.exp(-Math.max(0, dt) / WALK_TIME_CONSTANT));
}

export function interpolatePose(from: Pose, to: Pose, progress: number, intro = false): Pose {
  const t = Math.max(0, Math.min(1, progress));
  const travel = intro ? (t === 1 ? 1 : 1 - 2 ** (-10 * t)) : 1 - (1 - t) ** 4;
  const turn = intro ? travel : 1 - (1 - t) ** 2;
  const body = intro ? travel : 1 - (1 - t) ** 3;
  const mix = (a: number, b: number, weight: number) => a + (b - a) * weight;
  return { th: mix(from.th, to.th, travel), r: mix(from.r, to.r, body), yaw: mix(from.yaw, to.yaw, turn), y: mix(from.y, to.y, body), pitch: mix(from.pitch, to.pitch, body) };
}

/** Five unique works per 120-degree shelf. Ten uniform inner slots naturally
 * allocate 3 / 4 / 3 slots to the sectors; use only their first and last slots.
 */
export function itemPlacement(shelfIndex: number, itemIndex: number): { angle: number; side: WallSide } {
  if (itemIndex < 3) return { angle: -(shelfIndex * 5 + itemIndex * 2 + .5) * TAU / OUTER_SLOTS, side: "outer" };
  const slots = Array.from({ length: INNER_SLOTS }, (_, slot) => slot)
    .filter(slot => Math.floor((slot + .5) * TAU / INNER_SLOTS / SHELF_ARC) === shelfIndex);
  const slot = itemIndex === 3 ? slots[0] : slots[slots.length - 1];
  return { angle: -(slot + .5) * TAU / INNER_SLOTS, side: "inner" };
}
