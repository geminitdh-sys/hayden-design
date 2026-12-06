import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from "three";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";
import { PORTRAIT_COUNT, type PortraitCloud, type PortraitMesh } from "./types";
import CONFIG from "./config";

const CANDIDATE_COUNT = PORTRAIT_COUNT * 5;
const VISOR_COUNT = 950 + 380 + 140 + 1500 + 140;
const VOXEL_SIZE = 0.022;
const SHADE_RADIUS = 0.03;

function seededRandom() {
  let state = 0x4e6f61;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** The slow surface sampling and local depth estimates run entirely in a Worker. */
export function buildPortraitCloud(mesh: PortraitMesh): PortraitCloud {
  if (mesh.positions.length < 9 || mesh.positions.length % 3 !== 0) {
    throw new Error("The portrait mesh has no usable surface.");
  }
  const random = seededRandom();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(mesh.positions, 3));
  if (mesh.normals.length === mesh.positions.length) {
    geometry.setAttribute("normal", new BufferAttribute(mesh.normals, 3));
  }
  if (mesh.indices) geometry.setIndex(new BufferAttribute(mesh.indices, 1));
  if (!geometry.hasAttribute("normal")) geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  // Three 0.170 exposes this method; its matching @types package omits it.
  const sampler = new MeshSurfaceSampler(new Mesh(geometry)) as MeshSurfaceSampler & {
    setRandomGenerator(generator: () => number): MeshSurfaceSampler;
  };
  sampler.setRandomGenerator(random).build();
  const point = new Vector3();
  const normal = new Vector3();
  const candidates = new Float32Array(CANDIDATE_COUNT * 3);
  const candidateNormals = new Float32Array(CANDIDATE_COUNT * 3);
  const voxelKeys = new Int32Array(CANDIDATE_COUNT);
  const voxelCounts = new Map<number, number>();
  const minX = Math.floor(bounds.min.x / VOXEL_SIZE) - 1;
  const minY = Math.floor(bounds.min.y / VOXEL_SIZE) - 1;
  const minZ = Math.floor(bounds.min.z / VOXEL_SIZE) - 1;
  const width = Math.ceil(bounds.max.x / VOXEL_SIZE) - minX + 2;
  const height = Math.ceil(bounds.max.y / VOXEL_SIZE) - minY + 2;
  const faceHeights = new Map<number, number>();
  const faceKey = (x: number, y: number) => x + y * 128;
  const visorHalfWidth = CONFIG.visorWidth;
  const visorYOffset = CONFIG.visorYOffset;
  const faceHalfWidth = visorHalfWidth + .105;

  for (let i = 0; i < CANDIDATE_COUNT; i++) {
    sampler.sample(point, normal);
    normal.normalize();
    const offset = i * 3;
    candidates[offset] = point.x;
    candidates[offset + 1] = point.y;
    candidates[offset + 2] = point.z;
    candidateNormals[offset] = normal.x;
    candidateNormals[offset + 1] = normal.y;
    candidateNormals[offset + 2] = normal.z;

    const voxelKey = Math.floor(point.x / VOXEL_SIZE) - minX
      + (Math.floor(point.y / VOXEL_SIZE) - minY) * width
      + (Math.floor(point.z / VOXEL_SIZE) - minZ) * width * height;
    voxelKeys[i] = voxelKey;
    voxelCounts.set(voxelKey, (voxelCounts.get(voxelKey) ?? 0) + 1);

    if (normal.z >= 0.2 && point.x >= -faceHalfWidth && point.x <= faceHalfWidth
      && point.y >= 0.2 + visorYOffset && point.y <= 0.45 + visorYOffset) {
      const key = faceKey(Math.floor(point.x / 0.01), Math.floor(point.y / 0.01));
      faceHeights.set(key, Math.max(faceHeights.get(key) ?? -Infinity, point.z));
    }
  }
  geometry.dispose();

  // Every body point comes from the complete input model. The voxel cap evens
  // out surface density without imposing anatomical regions or point budgets.
  const bodyCount = PORTRAIT_COUNT - VISOR_COUNT;
  const targetPool = Math.min(CANDIDATE_COUNT, Math.ceil(bodyCount * 1.8));
  const counts = [...voxelCounts.values()];
  let low = 1;
  let high = counts.reduce((max, count) => Math.max(max, count), 1);
  while (low < high) {
    const cap = (low + high) >>> 1;
    let total = 0;
    for (const count of counts) total += Math.min(count, cap);
    if (total >= targetPool) high = cap;
    else low = cap + 1;
  }
  const keptPerVoxel = new Map<number, number>();
  const pool: number[] = [];
  for (let index = 0; index < CANDIDATE_COUNT; index++) {
    const key = voxelKeys[index];
    const kept = keptPerVoxel.get(key) ?? 0;
    if (kept < low) {
      pool.push(index);
      keptPerVoxel.set(key, kept + 1);
    }
  }
  if (pool.length < bodyCount) throw new Error("The portrait surface cannot fill the point cloud.");
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Keep model-space positions until the local depth estimates have been calculated.
  const positions = new Float32Array(PORTRAIT_COUNT * 3);
  const normals = new Float32Array(PORTRAIT_COUNT * 3);
  const parts = new Float32Array(PORTRAIT_COUNT);
  const seeds = new Float32Array(PORTRAIT_COUNT);
  const shade = new Float32Array(PORTRAIT_COUNT * 2);
  let cursor = 0;
  const appendCandidate = (index: number) => {
    const source = index * 3;
    const destination = cursor * 3;
    positions[destination] = candidates[source];
    positions[destination + 1] = candidates[source + 1];
    positions[destination + 2] = candidates[source + 2];
    normals[destination] = candidateNormals[source];
    normals[destination + 1] = candidateNormals[source + 1];
    normals[destination + 2] = candidateNormals[source + 2];
    parts[cursor] = 1;
    seeds[cursor++] = random();
  };
  for (let i = 0; i < bodyCount; i++) appendCandidate(pool[i]);

  const faceHeight = (x: number, y: number) => {
    const column = Math.floor(x / 0.01);
    const row = Math.floor(y / 0.01);
    let highest = -Infinity;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        highest = Math.max(highest, faceHeights.get(faceKey(column + dx, row + dy)) ?? -Infinity);
      }
    }
    return highest;
  };
  const clearance = CONFIG.visorClearance;
  const top = (x: number) => 0.378 - 0.022 * (x / visorHalfWidth) ** 2 + visorYOffset;
  const bottom = (x: number) => 0.282 + 0.032 * Math.exp(-((x / 0.034) ** 2))
    + 0.026 * (x / visorHalfWidth) ** 4 + visorYOffset;
  let faceFront = -Infinity;
  for (let x = -0.06; x <= 0.06001; x += 0.01) {
    for (let y = 0.30 + visorYOffset; y <= 0.36001 + visorYOffset; y += 0.01) {
      faceFront = Math.max(faceFront, faceHeight(x, y));
    }
  }
  // A missing front-facing patch still produces a finite, conservative fit.
  const fallbackFront = Number.isFinite(bounds.max.z) ? bounds.max.z : 0.32;
  const front = (Number.isFinite(faceFront) ? faceFront : fallbackFront) + clearance;
  let wrap = Infinity;
  for (let x = -visorHalfWidth; x <= visorHalfWidth; x += 0.01) {
    if (Math.abs(x) < 0.05) continue;
    let need = -Infinity;
    for (let y = bottom(x); y <= top(x); y += 0.005) need = Math.max(need, faceHeight(x, y));
    if (Number.isFinite(need)) wrap = Math.min(wrap, (front - need - 0.7 * clearance) / (x * x));
  }
  if (!Number.isFinite(wrap)) wrap = 2.4;
  const appendVisor = (x: number, y: number, depthOffset: number, part: number) => {
    const offset = cursor * 3;
    const jitter = 0.0008;
    positions[offset] = x + (random() - 0.5) * jitter;
    positions[offset + 1] = y + (random() - 0.5) * jitter;
    positions[offset + 2] = front - wrap * x * x + depthOffset + (random() - 0.5) * jitter;
    normal.set(2 * wrap * x, 0, 1).normalize();
    normals[offset] = normal.x;
    normals[offset + 1] = normal.y;
    normals[offset + 2] = normal.z;
    parts[cursor] = part;
    seeds[cursor++] = random();
  };
  for (let i = 0; i < 950; i++) {
    const x = (random() * 2 - 1) * visorHalfWidth;
    appendVisor(x, top(x) - random() ** 2 * 0.016, 0.004, 3);
  }
  for (let i = 0; i < 380; i++) {
    const x = (random() * 2 - 1) * visorHalfWidth;
    appendVisor(x, bottom(x), 0.002, 3);
  }
  for (const side of [-1, 1]) {
    const x = side * visorHalfWidth;
    for (let i = 0; i < 70; i++) appendVisor(x, bottom(x) + random() * (top(x) - bottom(x)), 0.002, 3);
  }
  for (let i = 0; i < 1500; i++) {
    const x = (random() * 2 - 1) * visorHalfWidth;
    appendVisor(x, bottom(x) + random() * (top(x) - bottom(x)), 0, 4);
  }
  for (const side of [-1, 1]) {
    const endX = side * visorHalfWidth;
    const endDepth = front - wrap * endX * endX;
    for (let i = 0; i < 70; i++) {
      const along = random();
      const x = endX + side * 0.03 * along;
      // Counteract the front curve so each arm runs straight back from its end.
      const depthOffset = endDepth - 0.15 * along - (front - wrap * x * x);
      appendVisor(x, top(endX) - 0.008, depthOffset, 3);
    }
  }
  if (cursor !== PORTRAIT_COUNT) throw new Error("The portrait point count is incorrect.");

  calculateDepth(candidates, positions, normals, shade, bounds.min, bounds.max);

  let glintMin = Infinity;
  let glintMax = -Infinity;
  for (let i = 0; i < PORTRAIT_COUNT; i++) {
    const offset = i * 3;
    positions[offset] *= CONFIG.modelScale;
    positions[offset + 1] = positions[offset + 1] * CONFIG.modelScale + CONFIG.modelYOffset;
    positions[offset + 2] *= CONFIG.modelScale;
    if (parts[i] === 3 || parts[i] === 4) {
      glintMin = Math.min(glintMin, positions[offset]);
      glintMax = Math.max(glintMax, positions[offset]);
    }
  }
  return { positions, normals, parts, random: seeds, shade,
    frameAccent: new Float32Array(PORTRAIT_COUNT), glintMin, glintMax };
}

function calculateDepth(
  candidates: Float32Array,
  positions: Float32Array,
  normals: Float32Array,
  shade: Float32Array,
  min: Vector3,
  max: Vector3,
) {
  const radius = SHADE_RADIUS;
  const radiusSquared = radius * radius;
  const minX = Math.floor(min.x / radius) - 2;
  const minY = Math.floor(min.y / radius) - 2;
  const minZ = Math.floor(min.z / radius) - 2;
  const width = Math.ceil(max.x / radius) - minX + 3;
  const height = Math.ceil(max.y / radius) - minY + 3;
  const depth = Math.ceil(max.z / radius) - minZ + 3;
  const slice = width * height;
  const firstHalf = CANDIDATE_COUNT / 2;
  const heads = new Int32Array(width * height * depth).fill(-1);
  const next = new Int32Array(firstHalf);
  for (let i = 0; i < firstHalf; i++) {
    const offset = i * 3;
    const key = Math.floor(candidates[offset] / radius) - minX
      + (Math.floor(candidates[offset + 1] / radius) - minY) * width
      + (Math.floor(candidates[offset + 2] / radius) - minZ) * slice;
    next[i] = heads[key];
    heads[key] = i;
  }
  const neighbourCounts = new Float32Array(PORTRAIT_COUNT);
  const absoluteRidges = new Float32Array(PORTRAIT_COUNT);
  for (let i = 0; i < PORTRAIT_COUNT; i++) {
    const offset = i * 3;
    const x = positions[offset];
    const y = positions[offset + 1];
    const z = positions[offset + 2];
    const cellX = Math.floor(x / radius) - minX;
    const cellY = Math.floor(y / radius) - minY;
    const cellZ = Math.floor(z / radius) - minZ;
    let count = 0;
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    for (let dz = -1; dz <= 1; dz++) {
      const gridZ = cellZ + dz;
      if (gridZ < 0 || gridZ >= depth) continue;
      for (let dy = -1; dy <= 1; dy++) {
        const gridY = cellY + dy;
        if (gridY < 0 || gridY >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const gridX = cellX + dx;
          if (gridX < 0 || gridX >= width) continue;
          let candidate = heads[gridX + gridY * width + gridZ * slice];
          while (candidate !== -1) {
            const candidateOffset = candidate * 3;
            const deltaX = candidates[candidateOffset] - x;
            const deltaY = candidates[candidateOffset + 1] - y;
            const deltaZ = candidates[candidateOffset + 2] - z;
            if (deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ <= radiusSquared) {
              count++;
              sumX += deltaX;
              sumY += deltaY;
              sumZ += deltaZ;
            }
            candidate = next[candidate];
          }
        }
      }
    }
    const ridge = count ? -(sumX * normals[offset] + sumY * normals[offset + 1] + sumZ * normals[offset + 2]) / (count * radius) : 0;
    shade[i * 2] = ridge;
    absoluteRidges[i] = Math.abs(ridge);
    neighbourCounts[i] = count;
  }
  absoluteRidges.sort();
  const ridgeScale = Math.max(absoluteRidges[Math.floor(PORTRAIT_COUNT * 0.9)], 1e-6);
  const sortedCounts = neighbourCounts.slice().sort();
  const medianCount = Math.max((sortedCounts[PORTRAIT_COUNT / 2 - 1] + sortedCounts[PORTRAIT_COUNT / 2]) / 2, 1);
  for (let i = 0; i < PORTRAIT_COUNT; i++) {
    shade[i * 2] = Math.max(-1, Math.min(1, shade[i * 2] / ridgeScale));
    shade[i * 2 + 1] = Math.max(0, Math.min(1, 1 - neighbourCounts[i] / (0.55 * medianCount)));
  }
}
