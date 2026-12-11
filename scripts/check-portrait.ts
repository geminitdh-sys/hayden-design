import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { Box3, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { preparePortraitGeometry } from "../src/lib/portrait/preparePortraitGeometry";
import { buildPortraitCloud } from "../src/lib/portrait/buildPortraitCloud";
import { refinePortraitDetails } from "../src/lib/portrait/refinePortraitDetails";
import CONFIG, { MODEL_HEIGHT } from "../src/lib/portrait/config";
import { PORTRAIT_COUNT } from "../src/lib/portrait/types";
import { FIRST_DRAW, HEADER, PACKED_BYTES, readHeader, STRIDE } from "../src/lib/portrait/packedPortrait";
import { packedGeometry } from "../src/lib/portrait/streamPortrait";

const started = performance.now();
const close = (actual: number, expected: number, message: string, tolerance = 2e-6) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} vs ${expected}`);
};
const finite = (values: ArrayLike<number>, label: string) => {
  for (let i = 0; i < values.length; i++) assert.ok(Number.isFinite(values[i]), `${label}[${i}] is not finite`);
};
function unitNormals(values: ArrayLike<number>, label: string) {
  finite(values, label);
  for (let i = 0; i < values.length; i += 3) {
    close(Math.hypot(values[i], values[i + 1], values[i + 2]), 1, `${label} normal ${i / 3}`, 2e-5);
  }
}
function centeredHeight(geometry: BufferGeometry, label: string) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const center = box.getCenter(new Vector3());
  close(box.max.y - box.min.y, MODEL_HEIGHT, `${label} height`);
  close(center.x, 0, `${label} center x`);
  close(center.y, 0, `${label} center y`);
  close(center.z, 0, `${label} center z`);
  finite(geometry.getAttribute("position").array, `${label} positions`);
  unitNormals(geometry.getAttribute("normal").array, label);
}

for (const [key, value] of Object.entries(CONFIG)) assert.ok(Number.isFinite(value), `CONFIG.${key} must be finite`);
assert.ok(CONFIG.modelScale > 0 && CONFIG.visorWidth > 0 && CONFIG.visorClearance >= 0);

// A generic indexed triangle has no normals. A second, non-indexed triangle
// carries normals and sits in a different, nested transform hierarchy.
const first = new BufferGeometry();
first.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, .2, 1, 0, .2, 0, 2, .4]), 3));
first.setIndex([0, 1, 2]);
const second = new BufferGeometry();
second.setAttribute("position", new BufferAttribute(new Float32Array([0, -.5, -.2, 2, -.5, .3, .5, 1.4, .6]), 3));
second.computeVertexNormals();
const firstMesh = new Mesh(first);
firstMesh.position.set(.7, -.3, .4);
firstMesh.scale.set(1.4, .8, 1.2);
const secondMesh = new Mesh(second);
secondMesh.rotation.set(.2, -.4, .1);
secondMesh.position.set(-.6, .9, .2);
const parent = new Group();
parent.rotation.set(.3, .2, -.1);
parent.position.set(2, -1, .6);
const nested = new Group();
nested.scale.set(.8, 1.3, 1.1);
nested.position.set(-.7, .5, -.2);
parent.add(firstMesh, nested);
nested.add(secondMesh);
const scene = new Group();
scene.position.set(-.3, .4, 1);
scene.add(parent);
scene.updateMatrixWorld(true);

const firstPositions = Float32Array.from(first.getAttribute("position").array);
const secondPositions = Float32Array.from(second.getAttribute("position").array);
const secondNormals = Float32Array.from(second.getAttribute("normal").array);
const originalIndices = Array.from(first.index!.array);
const sourceTransforms = [scene, parent, nested, firstMesh, secondMesh].map(object => ({
  position: object.position.toArray(), quaternion: object.quaternion.toArray(), scale: object.scale.toArray(),
}));
const expectedWorld: Vector3[] = [];
for (const mesh of [firstMesh, secondMesh]) {
  const position = mesh.geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) expectedWorld.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
}
const rotation = new Matrix4().makeRotationY(Math.PI);
const rotated = expectedWorld.map(point => point.clone().applyMatrix4(rotation));
const expectedBox = new Box3().setFromPoints(rotated);
const expectedCenter = expectedBox.getCenter(new Vector3());
const expectedScale = MODEL_HEIGHT / (expectedBox.max.y - expectedBox.min.y);
const prepared = preparePortraitGeometry(scene, Math.PI);
assert.equal(prepared.userData.sourceMeshCount, 2);
assert.equal(prepared.getAttribute("position").count, 6);
assert.equal(prepared.index!.count, 6);
assert.deepEqual(Array.from(prepared.index!.array), [0, 1, 2, 3, 4, 5], "Both indexed and non-indexed meshes survive merging");
centeredHeight(prepared, "synthetic merged geometry");
rotated.forEach((point, i) => {
  point.sub(expectedCenter).multiplyScalar(expectedScale);
  const actual = new Vector3().fromBufferAttribute(prepared.getAttribute("position"), i);
  close(actual.distanceTo(point), 0, `World transform and rotation of vertex ${i}`);
});
assert.equal(first.getAttribute("normal"), undefined, "Computing missing normals must not mutate the source");
assert.deepEqual(first.getAttribute("position").array, firstPositions);
assert.deepEqual(second.getAttribute("position").array, secondPositions);
assert.deepEqual(second.getAttribute("normal").array, secondNormals);
assert.deepEqual(Array.from(first.index!.array), originalIndices);
assert.equal(second.index, null);
assert.deepEqual([scene, parent, nested, firstMesh, secondMesh].map(object => ({
  position: object.position.toArray(), quaternion: object.quaternion.toArray(), scale: object.scale.toArray(),
})), sourceTransforms, "Source object transforms remain unchanged");
prepared.dispose(); first.dispose(); second.dispose();
const syntheticMs = performance.now() - started;

const file = await readFile(new URL("../assets/model/model.glb", import.meta.url));
const loader = new GLTFLoader();
// Geometry validation has no DOM and does not use textures. Keep the complete
// source geometry while bypassing only image decoding in this test process.
loader.register(() => ({ name: "geometry-check-skip-images", loadTexture: () => Promise.resolve(null) }));
const parseStarted = performance.now();
const gltf = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "");
let sourceMeshCount = 0;
gltf.scene.traverse(object => { if (object instanceof Mesh) sourceMeshCount++; });
const normalized = preparePortraitGeometry(gltf.scene);
assert.equal(normalized.userData.sourceMeshCount, sourceMeshCount);
centeredHeight(normalized, "uploaded model");
const modelBox = normalized.boundingBox!.clone();
const sourcePosition = normalized.getAttribute("position");
const sourceNormal = normalized.getAttribute("normal");
const parseAndNormalizeMs = performance.now() - parseStarted;
const sampleStarted = performance.now();
const cloud = buildPortraitCloud({
  positions: sourcePosition.array as Float32Array,
  normals: sourceNormal.array as Float32Array,
  indices: normalized.index!.array as Uint32Array,
});
const sampleMs = performance.now() - sampleStarted;
const beforePositions = cloud.positions.slice();
const beforeNormals = cloud.normals.slice();
const beforeShade = cloud.shade.slice();
const beforeParts = cloud.parts.slice();
const beforeRandom = cloud.random.slice();
const beforeGlint = [cloud.glintMin, cloud.glintMax];
refinePortraitDetails(cloud);
assert.deepEqual(cloud.shade, beforeShade, "Unchanged depth shading outside the two requested details");
assert.deepEqual(cloud.parts, beforeParts);
assert.deepEqual(cloud.random, beforeRandom);
assert.deepEqual([cloud.glintMin, cloud.glintMax], beforeGlint);
assert.equal(cloud.frameAccent.length, PORTRAIT_COUNT);
let narrowed = 0, raised = 0, tinted = 0, unaffected = 0;
for (let i = 0; i < PORTRAIT_COUNT; i++) {
  const offset = i * 3;
  const x = beforePositions[offset] / CONFIG.modelScale;
  const y = (beforePositions[offset + 1] - CONFIG.modelYOffset) / CONFIG.modelScale;
  const z = beforePositions[offset + 2] / CONFIG.modelScale;
  const noseRegion = cloud.parts[i] === 1 && Math.abs(x - .002) < .095 && y > .125 && y < .325 && z > .415;
  assert.equal(cloud.positions[offset + 1], beforePositions[offset + 1], "Nose height and all other Y positions stay unchanged");
  if (!noseRegion) {
    for (let axis = 0; axis < 3; axis++) {
      assert.equal(cloud.positions[offset + axis], beforePositions[offset + axis], "No position changes outside the nose");
      assert.equal(cloud.normals[offset + axis], beforeNormals[offset + axis], "No normal changes outside the nose");
    }
    unaffected++;
  } else {
    const afterX = cloud.positions[offset] / CONFIG.modelScale;
    const afterZ = cloud.positions[offset + 2] / CONFIG.modelScale;
    assert.ok(Math.abs(afterX - .002) <= Math.abs(x - .002) + 1e-7, "Nose only narrows");
    assert.ok(afterZ >= z - 1e-7 && afterZ - z <= .012001, "Bridge lift is small and forward only");
    if (Math.abs(afterX - x) > 1e-6) narrowed++;
    if (afterZ - z > 1e-6) raised++;
  }
  const accent = cloud.frameAccent[i];
  assert.ok(accent >= 0 && accent <= 1);
  if (accent > 0) {
    tinted++;
    assert.equal(cloud.parts[i], 1, "Existing visor remains unchanged");
    assert.ok(Math.abs(x - .002) < .329 && y > .225 && y < .418 && z > .420 && z < .478, "Green stays on the raised source frame");
  }
}
assert.ok(narrowed > 20 && raised > 20, "Both requested nose adjustments reach actual model points");
assert.ok(tinted > 50 && tinted < 3000, "The frame accent remains localized");
assert.ok(unaffected > 65_000, "At least 65,000 particle positions remain identical");
assert.equal(cloud.positions.length / 3, 66_000);
assert.equal(cloud.positions.length / 3, PORTRAIT_COUNT);
assert.equal(cloud.normals.length, PORTRAIT_COUNT * 3);
assert.equal(cloud.parts.length, PORTRAIT_COUNT);
assert.equal(cloud.random.length, PORTRAIT_COUNT);
assert.equal(cloud.shade.length, PORTRAIT_COUNT * 2);
for (const [name, values] of Object.entries(cloud)) {
  if (typeof values === "number") assert.ok(Number.isFinite(values), `${name} is finite`);
  else finite(values, name);
}
unitNormals(cloud.normals, "sampled model");
const counts: Record<string, number> = {};
let visorMin = Infinity, visorMax = -Infinity;
const bodyBox = new Box3();
const modelPoint = new Vector3();
for (let i = 0; i < PORTRAIT_COUNT; i++) {
  const part = cloud.parts[i];
  assert.ok(part === 1 || part === 3 || part === 4, `Unexpected generated body/hair/eye part ${part}`);
  counts[part] = (counts[part] ?? 0) + 1;
  const x = cloud.positions[i * 3], y = cloud.positions[i * 3 + 1], z = cloud.positions[i * 3 + 2];
  if (part === 1) {
    bodyBox.expandByPoint(new Vector3(x, y, z));
    modelPoint.set(x / CONFIG.modelScale, (y - CONFIG.modelYOffset) / CONFIG.modelScale, z / CONFIG.modelScale);
    assert.ok(modelBox.clone().expandByScalar(1e-6).containsPoint(modelPoint), "Sample lies within the normalized source after undoing CONFIG placement");
  } else {
    visorMin = Math.min(visorMin, x);
    visorMax = Math.max(visorMax, x);
  }
  assert.ok(cloud.random[i] >= 0 && cloud.random[i] <= 1);
  assert.ok(cloud.shade[i * 2] >= -1 && cloud.shade[i * 2] <= 1);
  assert.ok(cloud.shade[i * 2 + 1] >= 0 && cloud.shade[i * 2 + 1] <= 1);
}
assert.deepEqual(counts, { 1: 62_890, 3: 1_610, 4: 1_500 });
// Exercise the shipped bytes through the renderer's real normalized attributes.
const packedFile = await readFile(new URL("../public/hero-particles.bin", import.meta.url));
assert.equal(packedFile.byteLength, PACKED_BYTES);
const buffer = Uint8Array.from(packedFile).buffer;
const {center, extent, glint} = readHeader(buffer);
close(glint[0], cloud.glintMin, "Baked visor sweep minimum");
close(glint[1], cloud.glintMax, "Baked visor sweep maximum");
const {geometry} = packedGeometry(buffer, PORTRAIT_COUNT);
assert.equal(geometry.drawRange.count, FIRST_DRAW);
const prefixBox = new Box3();
let firstVisor = 0;
const bakedCounts: Record<string, number> = {};
for (let i = 0; i < PORTRAIT_COUNT; i++) {
  const part = geometry.getAttribute("aPart").getX(i);
  assert.equal(part, packedFile[HEADER + i * STRIDE + 9]);
  bakedCounts[part] = (bakedCounts[part] ?? 0) + 1;
  if (i >= FIRST_DRAW) continue;
  if (part !== 1) firstVisor++;
  modelPoint.fromBufferAttribute(geometry.getAttribute("position"), i);
  modelPoint.set(modelPoint.x * extent[0] + center[0], modelPoint.y * extent[1] + center[1], modelPoint.z * extent[2] + center[2]);
  prefixBox.expandByPoint(modelPoint);
}
assert.deepEqual(bakedCounts, counts);
assert.ok(firstVisor / FIRST_DRAW > (counts[3] + counts[4]) / PORTRAIT_COUNT);
for (const axis of ["x", "y", "z"] as const) {
  close(prefixBox.min[axis], bodyBox.min[axis], "First-frame silhouette minimum", .06);
  close(prefixBox.max[axis], bodyBox.max[axis], "First-frame silhouette maximum", .06);
}
geometry.dispose();
close(cloud.glintMin, visorMin, "Glint starts at visor-only minimum", 1e-7);
close(cloud.glintMax, visorMax, "Glint ends at visor-only maximum", 1e-7);
const expectedWorldBox = new Box3(
  modelBox.min.clone().multiplyScalar(CONFIG.modelScale).add(new Vector3(0, CONFIG.modelYOffset, 0)),
  modelBox.max.clone().multiplyScalar(CONFIG.modelScale).add(new Vector3(0, CONFIG.modelYOffset, 0)),
);
for (const axis of ["x", "y", "z"] as const) {
  close(bodyBox.min[axis], expectedWorldBox.min[axis], `${axis} sample minimum covers source`, .06);
  close(bodyBox.max[axis], expectedWorldBox.max[axis], `${axis} sample maximum covers source`, .06);
}
normalized.dispose();
gltf.scene.traverse(object => {
  if (!(object instanceof Mesh)) return;
  object.geometry.dispose();
  for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
});
console.log(JSON.stringify({
  passed: true, bytes: file.length, sourceMeshCount,
  vertices: sourcePosition.count, points: PORTRAIT_COUNT, parts: counts,
  details: { narrowed, raised, tinted, unaffected },
  normalizedBounds: { min: modelBox.min.toArray(), max: modelBox.max.toArray() },
  sampledWorldBounds: { min: bodyBox.min.toArray(), max: bodyBox.max.toArray() },
  glint: [cloud.glintMin, cloud.glintMax],
  milliseconds: {
    synthetic: Math.round(syntheticMs), parseAndNormalize: Math.round(parseAndNormalizeMs),
    sample: Math.round(sampleMs), total: Math.round(performance.now() - started),
  },
}, null, 2));
