import { PORTRAIT_COUNT } from "./types";

// HPT1, little endian. Header: magic, count, center[3], halfExtent[3], glint[2].
// Each 16-byte record contains xyz:i16, normal:unorm8[3], part:u8,
// ridge/thin/accent:unorm8, reserved:u8, random:unorm16.
export const HEADER = 40;
export const STRIDE = 16;
export const FIRST_DRAW = 15_000;
export const PACKED_BYTES = HEADER + STRIDE * PORTRAIT_COUNT;
export const MAGIC = 0x31545048;

export function readHeader(bytes: ArrayBuffer) {
  const v = new DataView(bytes);
  if (v.getUint32(0, true) !== MAGIC || v.getUint32(4, true) !== PORTRAIT_COUNT) {
    throw new Error("Invalid particle file");
  }
  const values = new Float32Array(bytes, 8, 8);
  if (!values.every(Number.isFinite) || values.slice(3, 6).some(n => n <= 0)) throw new Error("Invalid portrait bounds");
  return { center: values.subarray(0, 3), extent: values.subarray(3, 6), glint: values.subarray(6, 8) };
}
