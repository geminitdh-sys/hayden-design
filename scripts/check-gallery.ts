import assert from "node:assert/strict";
import * as THREE from "three";
import { ProjectCardWall } from "../src/lib/portrait/ProjectCardWall";
import { createBustOccluder } from "../src/lib/portrait/createBustOccluder";
import { PortraitHitMask } from "../src/lib/portrait/PortraitHitMask";
import { CAROUSEL_CONFIG, PROJECTS } from "../src/lib/portrait/projectGalleryConfig";
import { adjustedNose } from "../src/lib/portrait/refinePortraitDetails";
import { headRotation } from "../src/lib/portrait/shaders";
import CONFIG from "../src/lib/portrait/config";
import type { PortraitCloud } from "../src/lib/portrait/types";

// No WebGL context is required: browser checks cover pixels/shaders. This small Canvas
// stand-in lets the real renderer controller exercise geometry, input and resource lifetimes.
const noop = () => {};
const gradient = { addColorStop: noop };
const context = new Proxy({}, {
  get: (_, key) => key === "measureText" ? (text: string) => ({ width: text.length * 20 })
    : key === "createLinearGradient" || key === "createRadialGradient" ? () => gradient : noop,
  set: () => true,
});
const originalDocument = globalThis.document;
Object.defineProperty(globalThis, "document", {
  configurable: true, writable: true,
  value: { createElement: () => ({ width: 0, height: 0, getContext: () => context }) },
});
const renderer = { capabilities: { getMaxAnisotropy: () => 16 } } as THREE.WebGLRenderer;
const close = (actual: number, expected: number, tolerance = 1e-6) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
};
const light = new THREE.Vector3(0, 1, 2.6);
const wall = new ProjectCardWall(renderer, light, "en", noop);
const cards = wall.group.children as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[];

assert.equal(cards.length, 7);
assert.equal(wall.group.renderOrder, 1, "gallery and portrait layers share the same group-order bucket");
wall.update(0, 0.5, true);
assert.ok(cards.every(card => !card.visible));
const centerRay = new THREE.Raycaster(new THREE.Vector3(0, 0.35, 10), new THREE.Vector3(0, 0, -1));
assert.equal(wall.pick(centerRay), null, "invisible cards cannot be clicked during assembly");
wall.update(0, 1, true);
for (const card of cards) {
  assert.equal(card.renderOrder, 1);
  assert.equal(card.material.depthWrite, false);
  assert.equal(card.material.forceSinglePass, true);
  assert.equal(card.material.uniforms.uLight.value, light);
  assert.equal(card.material.uniforms.uMap.value.colorSpace, THREE.SRGBColorSpace);
  assert.equal(card.material.uniforms.uMap.value.anisotropy, 8);
  close(card.position.x ** 2 + (card.position.z - 2.3) ** 2, 4.8 ** 2);
}
close(cards[3].position.z, -2.5);
const vertices = cards[3].geometry.getAttribute("position");
assert.equal(vertices.count, 50);
assert.ok(vertices.getZ(0) > 0, "the edges must bend forward into a concave surface");
close(vertices.getZ(12), 0);
assert.equal(wall.pick(centerRay)?.project.id, "spatial-ui");

const initial = cards.map(card => card.position.clone());
for (let i = 0; i < 100; i++) wall.update(0.05, 1, true);
assert.ok(cards.every((card, i) => card.position.equals(initial[i])), "reduced motion must not drift");
wall.setHovered("spatial-ui");
wall.update(0, 1, true);
close(cards[3].scale.x, 1.04);
wall.resize(0.46);
assert.ok(cards[3].scale.x < 0.7 && cards[3].position.y > 0.35);
wall.resize(1.6);

const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 100);
camera.position.set(0, 0.35, 10);
camera.lookAt(0, 0.35, 0);
camera.updateMatrixWorld();
const cameraRay = new THREE.Raycaster();
cameraRay.setFromCamera(new THREE.Vector2(), camera);
assert.equal(wall.pick(cameraRay)?.project.id, "spatial-ui");
const exclusion = new THREE.Vector4(0, 0, 0.2, 0.2);
wall.setTextExclusions([exclusion]);
exclusion.set(1, 1, 0, 0);
assert.equal(wall.pick(cameraRay), null, "text veils should not leave invisible clickable cards");
assert.equal(cards[0].material.uniforms.uTextExclusions.value[0].z, 0.2, "exclusions are copied, not borrowed");
wall.setTextExclusions([]);
assert.equal(wall.pick(cameraRay)?.project.id, "spatial-ui");

wall.setHovered(null);
wall.update(0, 1, true);
let wraps = 0;
for (let frame = 0; frame < 1800; frame++) {
  const previous = cards.map(card => ({ x: card.position.x, opacity: card.material.uniforms.uOpacity.value }));
  wall.update(0.05, 1, false);
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const angle = Math.atan2(card.position.x, CAROUSEL_CONFIG.zPivot - card.position.z);
    assert.ok(angle >= -CAROUSEL_CONFIG.arcSpan / 2 && angle < CAROUSEL_CONFIG.arcSpan / 2);
    if (Math.abs(card.position.x - previous[i].x) > 3) {
      wraps++;
      assert.ok(previous[i].opacity < 0.02 && card.material.uniforms.uOpacity.value < 0.02,
        "a card must be effectively invisible on both sides of the wrap");
    }
  }
}
assert.ok(wraps >= 7, "all seven cards should loop over a full gallery cycle");

let textureDisposals = 0;
for (const card of cards) card.material.uniforms.uMap.value.addEventListener("dispose", () => textureDisposals++);
wall.setLanguage("zh");
assert.equal(textureDisposals, 7, "language changes release all replaced placeholder textures");
let geometryDisposals = 0;
cards[0].geometry.addEventListener("dispose", () => geometryDisposals++);
wall.dispose(); wall.dispose();
assert.equal(geometryDisposals, 1);
assert.equal(wall.group.children.length, 0);
assert.equal(wall.pick(centerRay), null);

// Exercise asynchronous real-image replacement and failure without downloading anything.
const originalLoad = THREE.TextureLoader.prototype.load;
type Pending = { texture: THREE.Texture; ready: (texture: THREE.Texture) => void; fail: (event: ErrorEvent) => void };
const pending: Pending[] = [];
THREE.TextureLoader.prototype.load = function (_url, ready, _progress, fail) {
  const texture = new THREE.Texture();
  pending.push({ texture, ready: ready!, fail: fail! });
  return texture;
};
const originalImages = PROJECTS.map(project => project.image);
try {
  PROJECTS[0].image = "/fixtures/real-image.jpg";
  PROJECTS[1].image = "/fixtures/missing-image.jpg";
  const imageWall = new ProjectCardWall(renderer, light, "en", noop);
  const imageCards = imageWall.group.children as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[];
  const originalFallback = imageCards[0].material.uniforms.uMap.value;
  const failedFallback = imageCards[1].material.uniforms.uMap.value;
  let fallbackDisposed = 0;
  originalFallback.addEventListener("dispose", () => fallbackDisposed++);
  pending[0].texture.image = { width: 1200, height: 300 };
  pending[0].ready(pending[0].texture);
  assert.equal(imageCards[0].material.uniforms.uMap.value, pending[0].texture);
  assert.equal(imageCards[0].material.uniforms.uImageAspect.value, 4, "the cover shader receives actual image aspect");
  assert.equal(fallbackDisposed, 1);
  pending[1].fail({} as ErrorEvent);
  assert.equal(imageCards[1].material.uniforms.uMap.value, failedFallback, "failed real images retain their placeholder");
  imageWall.setLanguage("zh");
  assert.equal(imageCards[0].material.uniforms.uMap.value, pending[0].texture, "language changes retain loaded real images");
  imageWall.dispose();
  const lateWall = new ProjectCardWall(renderer, light, "en", noop);
  const late = pending[2];
  lateWall.dispose();
  late.texture.image = { width: 200, height: 200 };
  late.ready(late.texture);
  assert.equal(lateWall.group.children.length, 0, "late image callbacks cannot resurrect a disposed wall");
} finally {
  THREE.TextureLoader.prototype.load = originalLoad;
  PROJECTS.forEach((project, index) => { project.image = originalImages[index]; });
}

// The silhouette copies the authored surface and shares the live animation uniforms.
const source = new THREE.BufferGeometry();
source.setAttribute("position", new THREE.Float32BufferAttribute([
  0.05, 0.18, 0.46, 0.002, 0.265, 0.46, -0.3, -0.5, 0.2,
], 3));
source.setIndex([0, 1, 2]);
source.computeVertexNormals();
const before = Array.from(source.getAttribute("position").array);
const beforeIndex = Array.from(source.index!.array);
const originalRotation = CONFIG.modelRotY;
CONFIG.modelRotY = 0.83;
try {
  const uHead = { value: new THREE.Vector2(0.1, -0.05) };
  const uAssemble = { value: 0.7 };
  const mask = createBustOccluder(source, uHead, uAssemble);
  assert.equal(mask.renderOrder, 2);
  assert.equal(mask.material.uniforms.uHead, uHead);
  assert.equal(mask.material.uniforms.uAssemble, uAssemble);
  assert.equal(mask.material.transparent, true);
  assert.equal(mask.material.depthTest, false);
  assert.equal(mask.material.depthWrite, false);
  assert.equal(mask.material.side, THREE.DoubleSide);
  assert.equal(mask.material.forceSinglePass, true);
  assert.ok(mask.material.vertexShader.includes(headRotation), "occluder must share the exact point-cloud head formula");
  assert.equal(mask.material.uniforms.uNight.value.getHexString(), "040504");
  assert.deepEqual(Array.from(source.getAttribute("position").array), before);
  assert.deepEqual(Array.from(source.index!.array), beforeIndex);
  assert.notEqual(mask.geometry.getAttribute("position").array, source.getAttribute("position").array);
  assert.notEqual(mask.geometry.index!.array, source.index!.array);
  const orientation = new THREE.Matrix4().makeRotationY(CONFIG.modelRotY);
  for (let i = 0; i < before.length / 3; i++) {
    const restored = new THREE.Vector3().fromBufferAttribute(mask.geometry.getAttribute("position"), i).applyMatrix4(orientation);
    const expected = adjustedNose(before[i * 3], before[i * 3 + 1], before[i * 3 + 2], new THREE.Vector3());
    assert.ok(restored.distanceTo(expected) < 1e-6, "model orientation must be applied exactly once");
  }
  mask.geometry.dispose(); mask.material.dispose();
} finally { CONFIG.modelRotY = originalRotation; source.dispose(); }

// Sparse points make it possible to check that hit testing uses the projected source
// silhouette, not a broad head rectangle, and that visor-only points do not occlude cards.
const cloud = {
  positions: new Float32Array([0.4, 0.5, 0.4, -0.65, -0.5, 0.1, -1.1, 0.5, 0.3]),
  parts: new Float32Array([1, 1, 3]),
  normals: new Float32Array(9), random: new Float32Array(3),
  shade: new Float32Array(6), frameAccent: new Float32Array(3), glintMin: -1.1, glintMax: -1.1,
} satisfies PortraitCloud;
const hitMask = new PortraitHitMask(cloud);
const head = new THREE.Vector2();
camera.position.set(0, 0, 5); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
const screenPoint = (point: THREE.Vector3) => {
  const projected = point.project(camera);
  return new THREE.Vector2(projected.x, projected.y);
};
const firstPoint = new THREE.Vector3(0.4, 0.5, 0.4);
assert.equal(hitMask.contains(screenPoint(firstPoint.clone()), camera, head), true);
assert.equal(hitMask.contains(new THREE.Vector2(), camera, head), false, "empty space between source samples stays interactive");
assert.equal(hitMask.contains(screenPoint(new THREE.Vector3(-1.1, 0.5, 0.3)), camera, head), false);
assert.equal(hitMask.contains(new THREE.Vector2(1.1, 0), camera, head), false);
head.set(0.3, 0.12);
const pivot = new THREE.Vector3(0, -1, 0);
const turned = firstPoint.clone().sub(pivot)
  .applyMatrix4(new THREE.Matrix4().makeRotationX(head.y))
  .applyMatrix4(new THREE.Matrix4().makeRotationY(head.x)).add(pivot);
assert.equal(hitMask.contains(screenPoint(turned.clone()), camera, head), true, "silhouette follows head rotation");
assert.equal(hitMask.contains(screenPoint(firstPoint.clone()), camera, head), false, "the old head location is released");
camera.aspect = 0.6; camera.updateProjectionMatrix();
assert.equal(hitMask.contains(screenPoint(turned.clone()), camera, head), true, "projection changes refresh the pointer mask");

Object.defineProperty(globalThis, "document", { configurable: true, writable: true, value: originalDocument });
console.log("PASS: gallery geometry, wrap fading, reduced motion, hover, mobile, text veils, image fallback, resource lifetimes, source-mesh occlusion and pointer silhouette.");
