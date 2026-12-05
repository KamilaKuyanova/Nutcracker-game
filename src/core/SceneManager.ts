import * as THREE from 'three';
import { settings } from '../config/settings';
import { CAMERA } from '../config/balance';

export type Quality = 'low' | 'high';

export class SceneManager {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly quality: Quality;
  private viewCenter: { x: number; y: number } | null = null;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.quality = detectQuality();
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.quality === 'high',
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality === 'high' ? 1.75 : 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 400);
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  private readonly resize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.applyView();
  };

  setViewCenter(center: { x: number; y: number } | null): void {
    this.viewCenter = center;
    this.applyView();
  }

  private applyView(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.viewCenter) {
      this.camera.setViewOffset(w, h, w / 2 - this.viewCenter.x, h / 2 - this.viewCenter.y, w, h);
    } else {
      this.camera.clearViewOffset();
    }
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('resize', this.resize);
    this.renderer.dispose();
  }
}

function detectQuality(): Quality {
  const params = new URLSearchParams(location.search);
  const forced = params.get('quality');
  if (forced === 'low' || forced === 'high') return forced;
  if (settings.quality !== 'auto') return settings.quality;
  const touch = matchMedia('(pointer: coarse)').matches;
  return touch || (navigator.hardwareConcurrency ?? 4) <= 2 ? 'low' : 'high';
}
