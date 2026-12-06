import { Matrix4, type PerspectiveCamera, type Vector2 } from "three";
import type { PortraitCloud } from "./types";

const WIDTH = 192;
const HEIGHT = 128;
const HEAD_EPSILON = .01;

/**
 * A conservative pointer-only silhouette derived from the actual body samples.
 * Rendering still uses the complete source mesh; this cache avoids raycasting
 * its two million triangles whenever a background card passes under the mouse.
 */
export class PortraitHitMask {
  private readonly samples: Float32Array;
  private readonly occupancy = new Uint8Array(WIDTH * HEIGHT);
  private readonly expanded = new Uint8Array(WIDTH * HEIGHT);
  private readonly projection = new Matrix4();
  private readonly cachedProjection = new Matrix4();
  private cachedHeadX = Number.NaN;
  private cachedHeadY = Number.NaN;

  constructor(cloud: PortraitCloud) {
    let count = 0;
    for (const part of cloud.parts) if (part === 1) count++;
    this.samples = new Float32Array(count * 4);
    let offset = 0;
    for (let i = 0; i < cloud.parts.length; i++) {
      if (cloud.parts[i] !== 1) continue;
      const source = i * 3;
      const y = cloud.positions[source + 1];
      const t = Math.max(0, Math.min(1, (y + 1.3) / .7));
      this.samples[offset++] = cloud.positions[source];
      this.samples[offset++] = y;
      this.samples[offset++] = cloud.positions[source + 2];
      this.samples[offset++] = t * t * (3 - 2 * t);
    }
  }

  contains(pointer: Vector2, camera: PerspectiveCamera, head: Vector2): boolean {
    if (pointer.x < -1 || pointer.x > 1 || pointer.y < -1 || pointer.y > 1) return false;
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!Number.isFinite(this.cachedHeadX)
      || Math.abs(head.x - this.cachedHeadX) >= HEAD_EPSILON
      || Math.abs(head.y - this.cachedHeadY) >= HEAD_EPSILON
      || !this.cachedProjection.equals(this.projection)) {
      this.rebuild(head);
    }
    const x = Math.min(WIDTH - 1, Math.floor((pointer.x * .5 + .5) * WIDTH));
    const y = Math.min(HEIGHT - 1, Math.floor((.5 - pointer.y * .5) * HEIGHT));
    return this.expanded[y * WIDTH + x] !== 0;
  }

  private rebuild(head: Vector2) {
    this.occupancy.fill(0);
    this.expanded.fill(0);
    const m = this.projection.elements;
    for (let i = 0; i < this.samples.length; i += 4) {
      const x = this.samples[i];
      const y = this.samples[i + 1] + 1;
      const z = this.samples[i + 2];
      const weight = this.samples[i + 3];
      // Same rotY * rotX and (0, -1, 0) pivot as headTurn() in the GLSL.
      const rx = head.y * weight;
      const ry = head.x * (.25 + .75 * weight);
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const rotatedZ = sx * y + cx * z;
      const worldX = cy * x + sy * rotatedZ;
      const worldY = cx * y - sx * z - 1;
      const worldZ = -sy * x + cy * rotatedZ;
      const w = m[3] * worldX + m[7] * worldY + m[11] * worldZ + m[15];
      if (w <= 0) continue;
      const ndcX = (m[0] * worldX + m[4] * worldY + m[8] * worldZ + m[12]) / w;
      const ndcY = (m[1] * worldX + m[5] * worldY + m[9] * worldZ + m[13]) / w;
      const ndcZ = (m[2] * worldX + m[6] * worldY + m[10] * worldZ + m[14]) / w;
      if (ndcX < -1 || ndcX > 1 || ndcY < -1 || ndcY > 1 || ndcZ < -1 || ndcZ > 1) continue;
      const px = Math.min(WIDTH - 1, Math.floor((ndcX * .5 + .5) * WIDTH));
      const py = Math.min(HEIGHT - 1, Math.floor((.5 - ndcY * .5) * HEIGHT));
      this.occupancy[py * WIDTH + px] = 1;
    }

    // Fill sub-cell sampling gaps, not the silhouette's whole bounding box.
    // The one-cell margin is deliberately conservative at the hair/ear edge.
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        if (!this.occupancy[y * WIDTH + x]) continue;
        for (let dy = -1; dy <= 1; dy++) {
          const row = y + dy;
          if (row < 0 || row >= HEIGHT) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const column = x + dx;
            if (column >= 0 && column < WIDTH) this.expanded[row * WIDTH + column] = 1;
          }
        }
      }
    }
    this.cachedProjection.copy(this.projection);
    this.cachedHeadX = head.x;
    this.cachedHeadY = head.y;
  }
}
