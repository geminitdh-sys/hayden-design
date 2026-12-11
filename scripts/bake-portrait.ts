import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Vector3 } from "three";
import { MeshoptSimplifier } from "meshoptimizer";
import { preparePortraitGeometry } from "../src/lib/portrait/preparePortraitGeometry";
import { buildPortraitCloud } from "../src/lib/portrait/buildPortraitCloud";
import { refinePortraitDetails, adjustedNose } from "../src/lib/portrait/refinePortraitDetails";
import CONFIG from "../src/lib/portrait/config";
import { PORTRAIT_COUNT } from "../src/lib/portrait/types";
import { HEADER, STRIDE, MAGIC, FIRST_DRAW } from "../src/lib/portrait/packedPortrait";

const file = await readFile(new URL("../assets/model/model.glb", import.meta.url));
const loader = new GLTFLoader();
loader.register(() => ({name: "geometry-only", loadTexture: () => Promise.resolve(null)}));
const gltf = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "");
const surface = preparePortraitGeometry(gltf.scene);
const positions = surface.getAttribute("position").array as Float32Array;
const indices = Uint32Array.from(surface.index!.array);
const cloud = buildPortraitCloud({positions, normals: surface.getAttribute("normal").array as Float32Array, indices});
refinePortraitDetails(cloud);

// Weighted random permutation without replacement. Each tier has a complete
// silhouette, with denser visor, front face and grazing-angle contour samples.
const order = Array.from({length: PORTRAIT_COUNT}, (_, i) => {
  const at = i * 3;
  const x = cloud.positions[at] / CONFIG.modelScale;
  const y = (cloud.positions[at + 1] - CONFIG.modelYOffset) / CONFIG.modelScale;
  const z = cloud.positions[at + 2] / CONFIG.modelScale;
  const face = Math.abs(x) < .35 && y > -.1 && y < .55 && z > .18;
  const contour = 1 - Math.abs(cloud.normals[at + 2]);
  const weight = cloud.parts[i] > 1 || cloud.frameAccent[i] > .1 ? 4 : (face ? 2.4 : 1) + contour ** 3;
  // Hash the index independently of the shader's size and breathing seed.
  let hash = Math.imul(i + 1, 0x9e3779b1);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  const random = ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
  return {i, key: -Math.log(1 - random) / weight};
}).sort((a,b) => a.key - b.key);

const result = Buffer.alloc(HEADER + STRIDE * PORTRAIT_COUNT);
result.writeUInt32LE(MAGIC);
result.writeUInt32LE(PORTRAIT_COUNT, 4);
const center = [], extent = [];
for (let axis = 0; axis < 3; axis++) {
  let low = Infinity, high = -Infinity;
  for (let k = axis; k < cloud.positions.length; k += 3) {
    low = Math.min(low, cloud.positions[k]); high = Math.max(high, cloud.positions[k]);
  }
  center.push(Math.fround((high + low) / 2)); extent.push(Math.fround((high - low) / 2));
  result.writeFloatLE(center[axis], 8 + axis * 4);
  result.writeFloatLE(extent[axis], 20 + axis * 4);
}
result.writeFloatLE(cloud.glintMin, 32); result.writeFloatLE(cloud.glintMax, 36);
const byte = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 255);
let maxPositionError = 0, earlyVisor = 0;
for (const [rank, {i}] of order.entries()) {
  const at = HEADER + rank * STRIDE;
  for (let axis = 0; axis < 3; axis++) {
    const source = cloud.positions[i * 3 + axis];
    const q = Math.round((source - center[axis]) / extent[axis] * 32767);
    result.writeInt16LE(q, at + axis * 2);
    maxPositionError = Math.max(maxPositionError, Math.abs(source - (center[axis] + q / 32767 * extent[axis])));
    result[at + 6 + axis] = byte(cloud.normals[i * 3 + axis] * .5 + .5);
  }
  result[at + 9] = cloud.parts[i];
  result[at + 10] = byte(cloud.shade[i * 2] * .5 + .5);
  result[at + 11] = byte(cloud.shade[i * 2 + 1]);
  result[at + 12] = byte(cloud.frameAccent[i]);
  result.writeUInt16LE(Math.round(cloud.random[i] * 65535), at + 14);
  if (rank < FIRST_DRAW && cloud.parts[i] > 1) earlyVisor++;
}
assert.ok(maxPositionError < .0001 && earlyVisor > 850);

// Only the background-card mask needs triangles. Simplify the real, refined
// source surface offline; portrait positions/normals above use full resolution.
await MeshoptSimplifier.ready;
// Weld texture/normal seams before simplification; neither attribute is used
// by the solid mask. Small cells also bound error on disconnected hair strands.
const cells = new Map<number, number>();
const sums: number[] = [], counts: number[] = [];
const welded = new Uint32Array(positions.length / 3);
for (let i = 0; i < welded.length; i++) {
  const x = positions[i*3], y = positions[i*3+1], z = positions[i*3+2];
  const key = (Math.round(x*128)+256)*1024*1024 + (Math.round(y*128)+256)*1024 + Math.round(z*128)+256;
  let cell = cells.get(key);
  if (cell === undefined) { cell = counts.length; cells.set(key, cell); counts.push(0); sums.push(0,0,0); }
  welded[i] = cell; counts[cell]++;
  sums[cell*3] += x; sums[cell*3+1] += y; sums[cell*3+2] += z;
}
const maskPoints = Float32Array.from(sums, (sum, i) => sum / counts[Math.floor(i/3)]);
const faces: number[] = [];
for (let i = 0; i < indices.length; i += 3) {
  const a = welded[indices[i]], b = welded[indices[i+1]], c = welded[indices[i+2]];
  if (a !== b && b !== c && c !== a) faces.push(a,b,c);
}
const [triangles, error] = MeshoptSimplifier.simplify(Uint32Array.from(faces), maskPoints, 3, 18000, .005);
const [remap, vertices] = MeshoptSimplifier.compactMesh(triangles);
assert.ok(vertices < 65536);
const mask = Buffer.alloc(12 + vertices * 6 + triangles.length * 2);
mask.write("HMS1"); mask.writeUInt32LE(vertices, 4); mask.writeUInt32LE(triangles.length, 8);
const p = new Vector3();
for (let i = 0; i < remap.length; i++) {
  if (remap[i] >= vertices) continue;
  adjustedNose(maskPoints[i*3], maskPoints[i*3+1], maskPoints[i*3+2], p);
  for (let axis=0; axis<3; axis++) {
    const value = p.getComponent(axis);
    assert.ok(Math.abs(value) <= 1);
    mask.writeInt16LE(Math.round(value * 32767), 12 + remap[i]*6 + axis*2);
  }
}
triangles.forEach((v, i) => mask.writeUInt16LE(v, 12 + vertices*6 + i*2));
await writeFile(new URL("../public/hero-particles.bin", import.meta.url), result);
await writeFile(new URL("../public/hero-mask.bin", import.meta.url), mask);
for (const [name, bytes] of Object.entries({source: file, particles: result, mask})) {
  console.log(name, bytes.length, "bytes;", gzipSync(bytes,{level:9}).length, "gzip -9");
}
console.log({firstFrameVisorPoints: earlyVisor, maxPositionError, maskTriangles: triangles.length/3, maskRelativeError:error});
