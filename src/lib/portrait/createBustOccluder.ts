import * as THREE from "three";
import CONFIG from "./config";
import { adjustedNose } from "./refinePortraitDetails";
import { headRotation } from "./shaders";

/** Reuse the complete authored surface, not a generated human proxy. */
export function createBustOccluder(
  source: THREE.BufferGeometry,
  uHead: THREE.IUniform<THREE.Vector2>,
  uAssemble: THREE.IUniform<number>,
) {
  const geometry = new THREE.BufferGeometry();
  const position = source.getAttribute("position").clone();
  const point = new THREE.Vector3();
  const undoOrientation = new THREE.Matrix4().makeRotationY(-CONFIG.modelRotY);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    // Match the tiny, existing nose refinement before the same head turn.
    adjustedNose(point.x, point.y, point.z, point);
    // preparePortraitGeometry already applies modelRotY. Undo it here so the
    // shader explicitly applies the config once, around the normalized origin.
    point.applyMatrix4(undoOrientation);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.setAttribute("position", position);
  if (source.index) geometry.setIndex(source.index.clone());
  return occluderMesh(geometry, uHead, uAssemble, CONFIG.modelRotY);
}

export function occluderMesh(geometry: THREE.BufferGeometry, uHead: THREE.IUniform<THREE.Vector2>,
  uAssemble: THREE.IUniform<number>, rotation = 0) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uHead, uAssemble,
      uModelScale: { value: CONFIG.modelScale },
      uModelYOffset: { value: CONFIG.modelYOffset },
      uModelRotY: { value: rotation },
      uNight: { value: new THREE.Color("#040504") },
    },
    vertexShader: /* glsl */ `
      uniform float uModelScale;
      uniform float uModelYOffset;
      uniform float uModelRotY;
      uniform vec2 uHead;
      ${headRotation}
      void main() {
        vec3 p = rotY(uModelRotY) * position * uModelScale;
        p.y += uModelYOffset;
        vec3 pivot = vec3(0., -1., 0.);
        p = headTurn(p, uHead) * (p - pivot) + pivot;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uNight;
      uniform float uAssemble;
      void main() {
        gl_FragColor = vec4(uNight, smoothstep(.45, .95, uAssemble));
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  material.forceSinglePass = true;
  const bustOccluder = new THREE.Mesh(geometry, material);
  bustOccluder.name = "bustOccluder";
  bustOccluder.renderOrder = 2;
  bustOccluder.frustumCulled = false;
  return bustOccluder;
}
