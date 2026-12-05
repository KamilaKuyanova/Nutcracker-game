import * as THREE from 'three';
import { CHARACTERS } from '../config/assets';
import { dampAngle } from '../core/angles';
import { BallerinaMarie } from './BallerinaMarie';

const NOTICE = 6;
const MODEL_HEIGHT = 1.45;

export class Marie {
  readonly root = new THREE.Group();
  private readonly doll = new BallerinaMarie();
  private facing: number;

  constructor(at: THREE.Vector3, private readonly home: number) {
    this.doll.root.scale.multiplyScalar(CHARACTERS.marie.height / MODEL_HEIGHT);
    this.root.add(this.doll.root);
    this.root.position.copy(at);
    this.facing = home;
    this.root.rotation.y = home;
  }

  get position(): THREE.Vector3 {
    return this.root.position;
  }

  update(dt: number, hero: THREE.Vector3): void {
    this.doll.idle(dt);
    const near = Math.hypot(hero.x - this.position.x, hero.z - this.position.z) < NOTICE;
    const want = near ? Math.atan2(hero.x - this.position.x, hero.z - this.position.z) : this.home;
    this.facing = dampAngle(this.facing, want, 3, dt);
    this.root.rotation.y = this.facing;
  }
}
