import * as THREE from 'three';
import { FOREST_SLOTS, assetUrl, hasAsset } from '../config/assets';
import type { CollisionSystem } from '../systems/CollisionSystem';
import type { LevelContext } from './Level';

export async function loadInterior(
  { loader, collision }: LevelContext,
  url: string,
  scale: number,
  floorY: number,
  walkThrough: RegExp,
): Promise<{ model: THREE.Object3D; box: THREE.Box3 } | null> {
  const inst = hasAsset(url) ? await loader.instantiate(assetUrl(url)) : null;
  if (!inst) {
    console.warn(`[Замок] нет модели ${url}`);
    return null;
  }
  const model = inst.root;
  model.scale.setScalar(scale);
  model.position.y = -floorY * scale;
  model.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(model);
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.receiveShadow = true;
    const material = (mesh.material as THREE.Material).name;
    if (!walkThrough.test(mesh.name) && !walkThrough.test(material)) collision.addFootprint(mesh, true, 0.3, 0.3);
    else if (/ceiling/i.test(mesh.name + material)) collision.blockers.push(mesh);
  });

  blockVoids(model, box, collision);

  const size = box.getSize(new THREE.Vector3());
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(size.x + 0.4, size.y + 0.4, size.z + 0.4),
    new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 1, side: THREE.BackSide }),
  );
  box.getCenter(shell.position);
  collision.blockers.push(shell);
  const room = new THREE.Group().add(model, shell);
  collision.bounds.set(new THREE.Vector2(box.min.x + 0.3, box.min.z + 0.3), new THREE.Vector2(box.max.x - 0.3, box.max.z - 0.3));
  return { model: room, box };
}

const VOID_CELL = 0.25;
const VOID_MARGIN = 0.15;
const down = new THREE.Vector3(0, -1, 0);

function blockVoids(model: THREE.Object3D, box: THREE.Box3, collision: CollisionSystem): void {
  const meshes: THREE.Mesh[] = [];
  model.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  const ray = new THREE.Raycaster();
  ray.far = 2.5;
  const from = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const floor = (x: number, z: number) => {
    ray.set(from.set(x, 1.5, z), down);
    return ray.intersectObjects(meshes, false).some((h) => h.point.y > -0.5 && !!h.face && normal.copy(h.face.normal).transformDirection(h.object.matrixWorld).y > 0.5);
  };
  for (let z = box.min.z + VOID_CELL / 2; z < box.max.z; z += VOID_CELL) {
    let start: number | null = null;
    for (let x = box.min.x + VOID_CELL / 2; x < box.max.x + VOID_CELL; x += VOID_CELL) {
      const solid = x < box.max.x && !floor(x, z);
      if (solid && start === null) start = x;
      if (solid || start === null) continue;
      const h = VOID_CELL / 2;
      collision.addBox(new THREE.Box3(new THREE.Vector3(start - h + VOID_MARGIN, 0, z - h), new THREE.Vector3(x - h - VOID_MARGIN, 4, z + h)));
      start = null;
    }
  }
}

export function torch(x: number, y: number, z: number, power = 18, range = 9): THREE.PointLight {
  const light = new THREE.PointLight(0xff9a4a, power, range, 1.6);
  light.position.set(x, y, z);
  return light;
}

export async function addDrifts({ loader, snow }: LevelContext, parent: THREE.Object3D, points: THREE.Vector3[]): Promise<void> {
  const url = FOREST_SLOTS.snowdrift.files[0];
  const gltf = hasAsset(url) ? await loader.load(assetUrl(url)) : null;
  for (const at of points) {
    if (gltf) {
      const drift = gltf.scene.clone();
      const size = new THREE.Box3().setFromObject(drift).getSize(new THREE.Vector3());
      drift.scale.setScalar(1.9 / Math.max(size.x, size.z));
      drift.position.copy(at);
      drift.rotation.y = at.x > 0 ? Math.PI : 0;
      drift.traverse((o) => (o.receiveShadow = true));
      parent.add(drift);
    }
    snow.addDrift(at, 1.7);
  }
}
