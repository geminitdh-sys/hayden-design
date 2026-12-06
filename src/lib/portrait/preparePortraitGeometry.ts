import { BufferAttribute, BufferGeometry, Mesh, Vector3, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import CONFIG, { MODEL_HEIGHT } from "./config";

/** Read every mesh as exported. No body, hair or facial geometry is generated. */
export function preparePortraitGeometry(scene: Object3D, rotationY = CONFIG.modelRotY) {
  scene.updateMatrixWorld(true);
  const surfaces: BufferGeometry[] = [];
  let merged: BufferGeometry | null = null;
  try {
    scene.traverse(object => {
      if (!(object instanceof Mesh)) return;
      const source = object.geometry;
      const position = source.getAttribute("position");
      if (!position || position.count < 3) return;
      // Retain only the attributes sampled by the portrait. Copy through getters
      // so indexed/non-indexed and interleaved attributes can be merged together.
      const geometry = new BufferGeometry();
      surfaces.push(geometry);
      const positions = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        positions[i * 3] = position.getX(i);
        positions[i * 3 + 1] = position.getY(i);
        positions[i * 3 + 2] = position.getZ(i);
      }
      geometry.setAttribute("position", new BufferAttribute(positions, 3));
      if (source.index) geometry.setIndex(source.index.clone());
      else geometry.setIndex(new BufferAttribute(Uint32Array.from({ length: position.count }, (_, i) => i), 1));
      const normal = source.getAttribute("normal");
      if (normal && normal.count === position.count) {
        const normals = new Float32Array(normal.count * 3);
        for (let i = 0; i < normal.count; i++) {
          normals[i * 3] = normal.getX(i);
          normals[i * 3 + 1] = normal.getY(i);
          normals[i * 3 + 2] = normal.getZ(i);
        }
        geometry.setAttribute("normal", new BufferAttribute(normals, 3));
      } else geometry.computeVertexNormals();
      geometry.applyMatrix4(object.matrixWorld);
      geometry.normalizeNormals();
    });
    if (!surfaces.length) throw new Error("Portrait model contains no triangle meshes");
    merged = surfaces.length === 1 ? surfaces[0] : mergeGeometries(surfaces, false);
    if (!merged) throw new Error("Portrait meshes could not be merged");
    merged.rotateY(rotationY);
    merged.computeBoundingBox();
    const bounds = merged.boundingBox!;
    const center = bounds.getCenter(new Vector3());
    const height = bounds.max.y - bounds.min.y;
    if (!Number.isFinite(height) || height <= 1e-8 || ![center.x, center.y, center.z].every(Number.isFinite)) {
      throw new Error("Portrait model has invalid bounds");
    }
    merged.translate(-center.x, -center.y, -center.z);
    const scale = MODEL_HEIGHT / height;
    merged.scale(scale, scale, scale);
    merged.normalizeNormals();
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    merged.userData.sourceMeshCount = surfaces.length;
    return merged;
  } catch (error) {
    merged?.dispose();
    throw error;
  } finally {
    for (const surface of surfaces) if (surface !== merged) surface.dispose();
  }
}
