export const PORTRAIT_COUNT = 66_000;

export type PortraitMesh = {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array | Uint16Array | null;
};

export type PortraitCloud = {
  positions: Float32Array;
  normals: Float32Array;
  parts: Float32Array;
  random: Float32Array;
  shade: Float32Array;
  frameAccent: Float32Array;
  glintMin: number;
  glintMax: number;
};

export type PortraitWorkerResult =
  | { type: 'ready'; cloud: PortraitCloud }
  | { type: 'error'; message: string };
