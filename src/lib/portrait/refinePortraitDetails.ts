import { Matrix3, Vector3 } from "three";
import CONFIG from "./config";
import type { PortraitCloud } from "./types";

const NOSE_CENTER_X = .002;
const smooth = (low: number, high: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
};
const bump = (value: number, radius: number) => {
  const t = Math.abs(value) / radius;
  return t >= 1 ? 0 : (1 - t * t) ** 2;
};

/** A bounded adjustment of existing nose samples; no vertices are added. */
export function adjustedNose(x: number, y: number, z: number, target: Vector3) {
  const dx = x - NOSE_CENTER_X;
  const front = smooth(.415, .44, z);
  const wing = smooth(.02, .04, Math.abs(dx))
    * (1 - smooth(.075, .095, Math.abs(dx))) * bump(y - .18, .055) * front;
  const bridge = bump(dx, .045) * bump(y - .265, .060) * front;
  return target.set(x - dx * .12 * wing, y, z + .012 * bridge);
}

/** Select the source model's raised frame, using its separation from the skin. */
function frameAccent(x: number, y: number, z: number) {
  const ax = Math.abs(x - NOSE_CENTER_X);
  const depth = smooth(.420, .435, z) * (1 - smooth(.462, .478, z));
  const height = smooth(.225, .238, y) * (1 - smooth(.405, .418, y));
  const sides = smooth(.045, .065, ax) * (1 - smooth(.310, .329, ax));
  const innerBoundary = .34 - .12 * smooth(0, .10, ax);
  const innerClearance = smooth(innerBoundary - .006, innerBoundary + .006, y);
  const top = .402 - .018 * (ax / .30) ** 4;
  const bottom = .342 - .105 * (1 - Math.exp(-((ax / .060) ** 2))) + .035 * (ax / .31) ** 8;
  const contour = Math.max(
    1 - smooth(.009, .018, Math.abs(y - top)),
    1 - smooth(.009, .018, Math.abs(y - bottom)),
    1 - smooth(.006, .016, Math.abs(ax - .310)),
  );
  const upperBridge = (1 - smooth(.045, .065, ax))
    * smooth(.382, .393, y) * (1 - smooth(.405, .418, y)) * smooth(.435, .445, z);
  return Math.max(height * sides * innerClearance, upperBridge) * depth * contour;
}

/** Apply only the two requested local edits after sampling; preserve every other point. */
export function refinePortraitDetails(cloud: PortraitCloud) {
  const adjusted = new Vector3();
  const plus = new Vector3();
  const minus = new Vector3();
  const normal = new Vector3();
  const jacobian = new Matrix3();
  const epsilon = .0001;
  const scale = CONFIG.modelScale;
  for (let i = 0; i < cloud.parts.length; i++) {
    if (cloud.parts[i] !== 1) continue;
    const at = i * 3;
    const x = cloud.positions[at] / scale;
    const y = (cloud.positions[at + 1] - CONFIG.modelYOffset) / scale;
    const z = cloud.positions[at + 2] / scale;
    cloud.frameAccent[i] = frameAccent(x, y, z);
    if (Math.abs(x - NOSE_CENTER_X) >= .095 || y <= .125 || y >= .325 || z <= .415) continue;
    adjustedNose(x, y, z, adjusted);
    if (adjusted.x === x && adjusted.z === z) continue;

    // Transform the existing normal by the deformation's inverse transpose.
    // The compact masks have zero slope at their boundaries, avoiding seams.
    adjustedNose(x + epsilon, y, z, plus);
    adjustedNose(x - epsilon, y, z, minus);
    const xx = (plus.x - minus.x) / (2 * epsilon);
    const zx = (plus.z - minus.z) / (2 * epsilon);
    adjustedNose(x, y + epsilon, z, plus);
    adjustedNose(x, y - epsilon, z, minus);
    const xy = (plus.x - minus.x) / (2 * epsilon);
    const zy = (plus.z - minus.z) / (2 * epsilon);
    adjustedNose(x, y, z + epsilon, plus);
    adjustedNose(x, y, z - epsilon, minus);
    const xz = (plus.x - minus.x) / (2 * epsilon);
    const zz = (plus.z - minus.z) / (2 * epsilon);
    jacobian.set(xx, xy, xz, 0, 1, 0, zx, zy, zz).invert().transpose();
    normal.fromArray(cloud.normals, at).applyMatrix3(jacobian).normalize();
    cloud.positions[at] = adjusted.x * scale;
    cloud.positions[at + 2] = adjusted.z * scale;
    normal.toArray(cloud.normals, at);
  }
}
