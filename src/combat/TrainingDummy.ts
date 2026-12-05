import * as THREE from 'three';
import type { Hittable } from './Combat';

const HP = 44;

export class TrainingDummy implements Hittable {
  readonly object = new THREE.Group();
  readonly radius = 0.45;
  hp = HP;
  onDown: (() => void) | null = null;

  private readonly body = new THREE.Group();
  private readonly materials: THREE.MeshStandardMaterial[] = [];
  private tilt = new THREE.Vector2();
  private tiltSpeed = new THREE.Vector2();
  private flash = 0;
  private fallen = 0;

  constructor(at: THREE.Vector3) {
    const cloth = this.material(0xb59a6e, 1);
    const pink = this.material(0xd98c8c, 0.8);
    const wood = this.material(0x6b4423, 0.9);
    const dark = this.material(0x1d1512, 0.4);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.12, 16), wood);
    base.position.y = 0.06;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), wood);
    pole.position.y = 0.45;

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), cloth);
    torso.scale.set(1, 1.25, 0.9);
    torso.position.y = 0.55;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), cloth);
    head.position.set(0, 1.08, 0.06);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 12), cloth);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 1.04, 0.33);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), dark);
    nose.position.set(0, 1.04, 0.47);
    this.body.add(torso, head, snout, nose);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16), pink);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(side * 0.17, 1.3, 0.02);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), dark);
      eye.position.set(side * 0.09, 1.14, 0.27);
      this.body.add(ear, eye);
    }

    this.body.position.y = 0.9;
    for (const m of this.body.children) m.position.y -= 0.35;
    this.object.add(base, pole, this.body);
    this.object.position.copy(at);
    this.object.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
  }

  get position(): THREE.Vector3 {
    return this.object.position;
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  hit(damage: number, from: THREE.Vector3): void {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - damage);
    this.flash = 1;
    const dx = this.position.x - from.x;
    const dz = this.position.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    const push = 2.5 + damage * 0.12;
    this.tiltSpeed.x += (dz / len) * push;
    this.tiltSpeed.y -= (dx / len) * push;
    if (!this.alive) {
      this.tiltSpeed.set((dz / len) * 4, (-dx / len) * 4);
      this.onDown?.();
    }
  }

  update(dt: number): void {
    if (this.alive) {
      this.tiltSpeed.addScaledVector(this.tilt, -60 * dt);
      this.tiltSpeed.multiplyScalar(Math.exp(-6 * dt));
      this.tilt.addScaledVector(this.tiltSpeed, dt);
    } else if (this.fallen < 1) {
      this.fallen = Math.min(1, this.fallen + dt * 2.2);
      const dir = this.tiltSpeed.clone().normalize();
      this.tilt.copy(dir.multiplyScalar(1.45 * easeOutBounce(this.fallen)));
    }
    this.body.rotation.set(this.tilt.x, 0, this.tilt.y);

    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 6);
      for (const m of this.materials) m.emissive.setScalar(this.flash * 0.6);
    }
  }

  dispose(): void {
    this.object.removeFromParent();
    this.object.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    for (const m of this.materials) m.dispose();
  }

  private material(color: number, roughness: number): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({ color, roughness });
    this.materials.push(m);
    return m;
  }
}

function easeOutBounce(t: number): number {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
  if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
  return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
}
