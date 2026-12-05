import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { hasAsset } from '../config/assets';

export interface ModelInstance {
  root: THREE.Object3D;
  animations: THREE.AnimationClip[];
}

export class AssetLoader {
  readonly manager = new THREE.LoadingManager();
  private readonly gltf: GLTFLoader;
  private readonly cache = new Map<string, Promise<GLTF | null>>();

  constructor() {
    this.gltf = new GLTFLoader(this.manager);
    this.gltf.setMeshoptDecoder(MeshoptDecoder);
  }

  exists(url: string): boolean {
    const base = import.meta.env.BASE_URL;
    return hasAsset(url.startsWith(base) ? url.slice(base.length) : url);
  }

  load(url: string): Promise<GLTF | null> {
    let p = this.cache.get(url);
    if (!p) {
      const ok = this.exists(url);
      p = Promise.resolve().then(async () => {
        if (!ok) {
          console.info(`[AssetLoader] Файл не найден: ${url} — используется временная замена.`);
          return null;
        }
        try {
          const gltf = await this.gltf.loadAsync(url);
          gltf.scene.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (mesh.isMesh) {
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });
          return gltf;
        } catch (err) {
          console.error(`[AssetLoader] Ошибка загрузки ${url}:`, err);
          return null;
        }
      });
      this.cache.set(url, p);
    }
    return p;
  }

  async instantiate(url: string): Promise<ModelInstance | null> {
    const gltf = await this.load(url);
    if (!gltf) return null;
    return { root: cloneSkinned(gltf.scene), animations: gltf.animations };
  }

  async loadAnimations(urls: string[]): Promise<THREE.AnimationClip[]> {
    const list = await Promise.all(urls.map((u) => this.load(u)));
    return list.flatMap((g, i) =>
      (g?.animations ?? []).map((clip) => {
        if (/mixamo/i.test(clip.name) || g!.animations.length === 1) {
          const file = urls[i].split('/').pop()!.replace(/\.(glb|gltf)$/i, '');
          clip.name = file;
        }
        return clip;
      }),
    );
  }

  dispose(): void {
    for (const p of this.cache.values()) {
      void p.then((g) => g && disposeObject(g.scene));
    }
    this.cache.clear();
  }
}

export function disposeObject(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      m.dispose();
    }
  });
}

export function normalizeHeight(root: THREE.Object3D, height: number): void {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  if (size.y > 0) root.scale.multiplyScalar(height / size.y);
  box.setFromObject(root);
  root.position.y -= box.min.y;
}
