import * as THREE from 'three';
import { BallerinaMarie } from '../characters/BallerinaMarie';
import { MouseKing } from '../characters/MouseKing';
import { PlaceholderNutcracker } from '../characters/PlaceholderNutcracker';
import { disposeObject, type AssetLoader } from '../core/AssetLoader';
import type { SpeakerId } from '../story/speakers';

const SIZE = 320;
const FRAME: Partial<Record<SpeakerId, number>> = { marie: 0.24, nutcracker: 0.3, king: 0.2 };
const SPAN: Partial<Record<SpeakerId, number>> = { marie: 0.52, king: 0.5 };

export async function renderPortraits(_loader: AssetLoader): Promise<Partial<Record<SpeakerId, string>>> {
  const models: Partial<Record<SpeakerId, THREE.Object3D>> = {};
  const marie = new BallerinaMarie();
  models.marie = marie.root;
  const nutcracker = new PlaceholderNutcracker();
  models.nutcracker = nutcracker.root;
  const king = new MouseKing();
  king.animate(0);
  models.king = king.root;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x4a2c1c, 1.6));
  const key = new THREE.DirectionalLight(0xffe2b8, 2.2);
  key.position.set(1.5, 2.5, 3);
  const rim = new THREE.DirectionalLight(0xffd59a, 1.4);
  rim.position.set(-2, 2, -2);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 50);

  const out: Partial<Record<SpeakerId, string>> = {};
  for (const [who, model] of Object.entries(models) as [SpeakerId, THREE.Object3D][]) {
    scene.add(model);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const h = box.max.y - box.min.y;
    const look = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y - h * (FRAME[who] ?? 0.2), (box.min.z + box.max.z) / 2);
    const dist = (h * (SPAN[who] ?? 0.42)) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.position.set(look.x + dist * 0.3, look.y - h * 0.02, look.z + dist * 0.95);
    camera.lookAt(look);
    renderer.render(scene, camera);
    out[who] = renderer.domElement.toDataURL('image/png');
    scene.remove(model);
  }

  disposeObject(nutcracker.root);
  disposeObject(marie.root);
  disposeObject(king.root);
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
