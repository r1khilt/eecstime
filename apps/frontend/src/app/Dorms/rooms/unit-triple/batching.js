// Merge only siblings with identical shading and visibility. Each movable
// planner item, drawer, swivel and furnished-only group keeps its transform.
import { Mesh } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function batchFurniture(parent) {
  const batches = new Map();
  for (const child of parent.children) {
    if (!child.isMesh) {
      batchFurniture(child);
      continue;
    }
    if (child.isReflector || child.isInstancedMesh || child.children.length ||
        child.material.transparent || child.material.isShaderMaterial ||
        Object.keys(child.userData).length || !child.visible) continue;
    const key = [child.material.id, child.castShadow, child.receiveShadow, child.renderOrder,
      ...Object.keys(child.geometry.attributes)].join('/');
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(child);
  }
  for (const pieces of batches.values()) {
    if (pieces.length < 2) continue;
    const shapes = pieces.map(piece => {
      piece.updateMatrix();
      const geo = piece.geometry;
      return (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(piece.matrix);
    });
    const first = pieces[0];
    const mesh = new Mesh(mergeGeometries(shapes), first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    parent.remove(...pieces);
    parent.add(mesh);
  }
}
