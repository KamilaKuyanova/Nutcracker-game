import * as THREE from 'three';
import { CAMERA } from '../config/balance';
import { settings } from '../config/settings';
import type { CollisionSystem } from './CollisionSystem';
import type { InputManager } from './InputManager';

export class CameraController {
  yaw = 0;
  pitch = 0.32;
  private distance: number = CAMERA.distance;
  private wantedDistance: number = CAMERA.distance;
  private readonly focus = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();
  private initialized = false;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly collision: CollisionSystem,
  ) {}

  update(dt: number, input: InputManager, target: THREE.Vector3): void {
    const m = input.mouseDelta();
    const k = CAMERA.sensitivity * settings.sensitivity;
    this.yaw -= m.x * k;
    this.pitch = THREE.MathUtils.clamp(this.pitch + m.y * k, CAMERA.minPitch, CAMERA.maxPitch);
    this.wantedDistance = THREE.MathUtils.clamp(
      this.wantedDistance + input.wheelDelta() * 0.6,
      CAMERA.minDistance,
      CAMERA.maxDistance,
    );
    this.place(dt, target);
  }

  orbit(dt: number, target: THREE.Vector3): void {
    this.yaw += dt * 0.08;
    this.pitch = 0.22;
    this.wantedDistance = 9;
    this.place(dt, target);
  }

  private place(dt: number, target: THREE.Vector3): void {
    const wanted = new THREE.Vector3(target.x, target.y + CAMERA.targetHeight, target.z);
    if (!this.initialized) {
      this.focus.copy(wanted);
      this.initialized = true;
    } else {
      this.focus.lerp(wanted, 1 - Math.exp(-CAMERA.followLerp * dt));
    }

    const cp = Math.cos(this.pitch);
    this.dir.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);

    const wantedDistance = this.wantedDistance;
    const free = this.collision.raycast(this.focus, this.dir, wantedDistance + 0.3) - 0.3;
    const limit = Math.max(0.6, Math.min(wantedDistance, free));
    if (limit < this.distance) this.distance = limit;
    else this.distance += (limit - this.distance) * (1 - Math.exp(-4 * dt));

    this.camera.position.copy(this.focus).addScaledVector(this.dir, this.distance);
    if (this.camera.position.y < 0.25) this.camera.position.y = 0.25;
    this.camera.lookAt(this.focus);
  }
}
