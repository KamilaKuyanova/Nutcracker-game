import * as THREE from 'three';
import { assetUrl, findVariants, hasAsset, type EnvSlot, type FitRule } from '../config/assets';
import type { AssetLoader } from './AssetLoader';

export type Kit<K extends string> = Record<K, THREE.Object3D[]>;

export async function loadKit<K extends string>(
  loader: AssetLoader,
  slots: Record<K, EnvSlot>,
  label: string,
): Promise<Kit<K>> {
  const entries = await Promise.all(
    (Object.entries(slots) as [K, EnvSlot][]).map(async ([key, slot]) => {
      const packFiles = (slot.files ?? []).filter(hasAsset);
      const files = packFiles.length ? packFiles : findVariants(slot.dir, slot.name);
      const loaded = await Promise.all(files.map((f) => loader.instantiate(assetUrl(f))));
      const templates = loaded
        .filter((x) => x !== null)
        .map((inst) => fitModel(simplifyMaterials(inst.root), slot.fit));
      return [key, templates, files] as const;
    }),
  );
  const kit = {} as Kit<K>;
  const report: string[] = [];
  for (const [key, templates, files] of entries) {
    kit[key] = templates;
    report.push(
      templates.length
        ? `  ✔ ${key}: ${templates.length} GLB (${files.map((f) => f.split('/').pop()).join(', ')})`
        : `  · ${key}: нет файла — процедурная модель`,
    );
  }
  console.info(`[Окружение] ${label}\n${report.join('\n')}`);
  return kit;
}

function simplifyMaterials(root: THREE.Object3D): THREE.Object3D {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(toStandard);
    else mesh.material = toStandard(mesh.material);
  });
  return root;
}

const standardCache = new WeakMap<THREE.Material, THREE.Material>();

function toStandard(m: THREE.Material): THREE.Material {
  const pm = m as THREE.MeshPhysicalMaterial;
  if (!pm.isMeshPhysicalMaterial) {
    capMetalness(m);
    return m;
  }
  const cached = standardCache.get(m);
  if (cached) return cached;
  const s = new THREE.MeshStandardMaterial({
    name: pm.name,
    color: pm.color,
    map: pm.map,
    roughness: pm.roughness,
    roughnessMap: pm.roughnessMap,
    metalness: pm.metalness,
    metalnessMap: pm.metalnessMap,
    normalMap: pm.normalMap,
    emissive: pm.emissive,
    emissiveMap: pm.emissiveMap,
    emissiveIntensity: pm.emissiveIntensity,
    vertexColors: pm.vertexColors,
    side: pm.side,
    flatShading: pm.flatShading,
    alphaTest: pm.alphaTest,
    transparent: pm.transparent || pm.transmission > 0,
    opacity: pm.transmission > 0 ? Math.min(pm.opacity, 1 - pm.transmission * 0.45) : pm.opacity,
    depthWrite: pm.transmission > 0 ? false : pm.depthWrite,
  });
  capMetalness(s);
  standardCache.set(m, s);
  return s;
}

function capMetalness(m: THREE.Material): void {
  const sm = m as THREE.MeshStandardMaterial;
  if (sm.isMeshStandardMaterial && !sm.envMap && sm.metalness > 0.35) sm.metalness = 0.35;
}

export function fitModel(model: THREE.Object3D, fit: FitRule): THREE.Group {
  const wrap = new THREE.Group();
  wrap.add(model);
  const box = new THREE.Box3();
  const size = new THREE.Vector3();

  const measure = () => {
    wrap.updateMatrixWorld(true);
    box.setFromObject(model);
    box.getSize(size);
  };

  measure();
  if (fit.alignLongestToZ && size.x > size.z) {
    model.rotation.y += Math.PI / 2;
    measure();
  }
  let k = 1;
  if (fit.height && size.y > 0) k = fit.height / size.y;
  else if (fit.size) k = fit.size / Math.max(size.x, size.y, size.z, 1e-6);
  model.scale.multiplyScalar(k);
  measure();
  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;
  wrap.updateMatrixWorld(true);
  return wrap;
}

export function instanceModels(
  templates: THREE.Object3D[],
  placements: THREE.Matrix4[],
  variantOf: (i: number) => number,
  castShadow = true,
): THREE.InstancedMesh[] {
  const out: THREE.InstancedMesh[] = [];
  templates.forEach((tpl, v) => {
    const mine = placements.filter((_, i) => variantOf(i) === v);
    if (!mine.length) return;
    tpl.updateMatrixWorld(true);
    tpl.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const local = mesh.matrixWorld.clone();
      const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, mine.length);
      const m = new THREE.Matrix4();
      mine.forEach((p, i) => im.setMatrixAt(i, m.multiplyMatrices(p, local)));
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = castShadow;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      out.push(im);
    });
  });
  return out;
}

export function pick<T>(list: T[], rng: () => number): T {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function placeCopy(tpl: THREE.Object3D): THREE.Object3D {
  const c = tpl.clone(true);
  c.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return c;
}
