import { BufferAttribute, BufferGeometry } from "three";
import { PortraitHitMask } from "./PortraitHitMask";
import { FIRST_DRAW, HEADER, readHeader, STRIDE } from "./packedPortrait";

/** Only the card wall needs triangles. The point portrait needs no mask to start. */
export function decodeBackdrop(buffer: ArrayBuffer) {
  const header = new DataView(buffer);
  const vertices = header.getUint32(4, true);
  const indices = header.getUint32(8, true);
  const indexOffset = 12 + vertices * 6;
  if (header.getUint32(0, true) !== 0x31534d48 || !vertices || !indices ||
      indices % 3 || buffer.byteLength !== indexOffset + indices * 2) {
    throw new Error("Invalid portrait mask");
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Int16Array(buffer, 12, vertices * 3), 3, true));
  geometry.setIndex(new BufferAttribute(new Uint16Array(buffer, indexOffset, indices), 1));
  return geometry;
}

/** A small, fixed silhouette cache for pointer picking, independent of the draw budget. */
export function createPickMask(buffer: ArrayBuffer) {
  const {center, extent} = readHeader(buffer);
  const source = new DataView(buffer);
  const positions = new Float32Array(FIRST_DRAW * 3);
  const parts = new Float32Array(FIRST_DRAW);
  for (let i = 0; i < FIRST_DRAW; i++) {
    const offset = HEADER + i * STRIDE;
    parts[i] = source.getUint8(offset + 9);
    for (let axis = 0; axis < 3; axis++) {
      positions[i * 3 + axis] = center[axis] + extent[axis] * source.getInt16(offset + axis * 2, true) / 32767;
    }
  }
  return new PortraitHitMask({positions, parts});
}
