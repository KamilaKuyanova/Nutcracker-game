import * as THREE from 'three';
import type { CollisionSystem } from '../systems/CollisionSystem';

export interface Hittable {
  readonly position: THREE.Vector3;
  readonly radius: number;
  readonly alive: boolean;
  hit(damage: number, from: THREE.Vector3, freeze?: number): void;
}

export interface Swing {
  origin: THREE.Vector3;
  facing: number;
  range: number;
  arc: number;
  damage: number;
  freeze?: number;
}

const eye = new THREE.Vector3();
const aim = new THREE.Vector3();

export class Combat {
  private readonly targets = new Set<Hittable>();

  constructor(private readonly collision: CollisionSystem) {}

  add(t: Hittable): void {
    this.targets.add(t);
  }

  remove(t: Hittable): void {
    this.targets.delete(t);
  }

  clear(): void {
    this.targets.clear();
  }

  swing({ origin, facing, range, arc, damage, freeze = 0 }: Swing): number {
    const half = THREE.MathUtils.degToRad(arc) / 2;
    let hits = 0;
    for (const t of this.targets) {
      if (!t.alive) continue;
      const dx = t.position.x - origin.x;
      const dz = t.position.z - origin.z;
      const dist = Math.hypot(dx, dz) - t.radius;
      if (dist > range) continue;
      if (dist > 0.3 && Math.abs(angleDiff(Math.atan2(dx, dz), facing)) > half) continue;

      eye.set(origin.x, origin.y + 1, origin.z);
      aim.set(t.position.x, t.position.y + 1, t.position.z);
      if (!this.collision.lineOfSight(eye, aim)) continue;

      t.hit(damage, origin, freeze);
      hits++;
    }
    return hits;
  }
}

export function angleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
