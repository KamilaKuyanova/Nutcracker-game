import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function mergeModel(root: THREE.Object3D, cell = 20): THREE.Group {
  root.updateMatrixWorld(true);
  const buckets = new Map<string, { material: THREE.Material; parts: THREE.BufferGeometry[] }>();
  const center = new THREE.Vector3();

  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    geo.deleteAttribute('uv');
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    geo.computeBoundingBox();
    geo.boundingBox!.getCenter(center);
    const key = `${mesh.material.uuid}:${Math.floor(center.x / cell)}:${Math.floor(center.z / cell)}`;
    let bucket = buckets.get(key);
    if (!bucket) buckets.set(key, (bucket = { material: mesh.material, parts: [] }));
    bucket.parts.push(geo);
  });

  const out = new THREE.Group();
  for (const { material, parts } of buckets.values()) {
    const merged = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    out.add(mesh);
  }
  return out;
}
