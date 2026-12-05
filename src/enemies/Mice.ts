import * as THREE from 'three';
import { MouseSoldier } from '../characters/MouseSoldier';
import { angleDiff, type Combat, type Hittable } from '../combat/Combat';
import { CAPTAIN, MOUSE } from '../config/balance';
import { dampAngle } from '../core/angles';
import type { Sound } from '../core/Sound';
import type { CollisionSystem } from '../systems/CollisionSystem';
import { NavGrid } from './NavGrid';

export interface Prey {
  readonly position: THREE.Vector3;
  readonly hp: number;
  hurt(damage: number, from: THREE.Vector3): boolean;
}

type State = 'idle' | 'chase' | 'attack' | 'stagger' | 'dead';

const BITE_AT = 0.45;
const DEAD_FOR = 2.2;
const BODY = 0.4;
const tmp = new THREE.Vector3();
const before = new THREE.Vector3();

export class Mouse implements Hittable {
  readonly object = new THREE.Group();
  readonly radius: number;
  hp: number;
  private readonly damage: number;
  private readonly size: number;
  state: State;
  deadTime = 0;

  private readonly velocity = new THREE.Vector3();
  private readonly materials: THREE.MeshStandardMaterial[] = [];
  private facing = 0;
  private timer = 0;
  private cooldown = 0;
  private bitten = false;
  private flash = 0;
  private frozen = 0;
  private route: THREE.Vector3[] = [];
  private routeTimer = 0;

  private readonly animator: MouseSoldier;

  constructor(
    at: THREE.Vector3,
    alert: boolean,
    private readonly world: Mice,
    readonly captain = false,
  ) {
    this.size = captain ? CAPTAIN.size : 1;
    this.hp = captain ? CAPTAIN.hp : MOUSE.hp;
    this.damage = captain ? CAPTAIN.damage : MOUSE.damage;
    this.radius = MOUSE.radius * this.size;
    this.animator = new MouseSoldier(captain);
    const own = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    this.animator.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const shared = mesh.material as THREE.MeshStandardMaterial;
      if (!own.has(shared)) own.set(shared, shared.clone());
      mesh.material = own.get(shared)!;
    });
    this.materials.push(...own.values());
    this.animator.root.scale.setScalar(this.size);
    this.object.add(this.animator.root);
    this.object.position.copy(at);
    this.state = alert ? 'chase' : 'idle';
  }

  get position(): THREE.Vector3 {
    return this.object.position;
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  hit(damage: number, from: THREE.Vector3, freeze = 0): void {
    if (!this.alive) return;
    this.frozen = Math.max(this.frozen, freeze);
    this.hp = Math.max(0, this.hp - damage);
    this.flash = 1;
    const dx = this.position.x - from.x;
    const dz = this.position.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    this.velocity.set((dx / len) * 5, 0, (dz / len) * 5);
    this.world.sound.squeak(0.8);
    if (this.alive) {
      if (!this.captain || freeze > 0) this.go('stagger');
      return;
    }
    this.go('dead');
    this.world.died(this);
  }

  update(dt: number, prey: Prey): void {
    this.timer += dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.flash > 0 || this.frozen > 0) {
      this.flash = Math.max(0, this.flash - dt * 5);
      this.frozen = Math.max(0, this.frozen - dt);
      const ice = this.frozen > 0 ? 0.35 : 0;
      for (const m of this.materials) m.emissive.setRGB(this.flash * 0.8, ice * 0.6, ice);
    }
    if (this.state === 'dead') return this.lie(dt);
    if (this.frozen > 0) {
      this.timer = 0;
      return;
    }

    const p = this.position;
    const target = prey.position;
    const dist = Math.hypot(target.x - p.x, target.z - p.z);
    let speed = 0;
    let goal: THREE.Vector3 | null = null;

    switch (this.state) {
      case 'idle':
        if (dist < MOUSE.sight) this.go('chase');
        break;
      case 'chase':
        if (prey.hp <= 0) break;
        if (dist < MOUSE.attackRange * this.size && this.cooldown === 0) {
          this.go('attack');
          this.animator.play('attack', 0.1, true);
          break;
        }
        goal = target;
        speed = dist < MOUSE.attackRange * this.size ? 0 : MOUSE.speed;
        break;
      case 'attack': {
        const length = this.animator.duration();
        this.turnTo(target, dt);
        if (!this.bitten && this.timer > length * BITE_AT) {
          this.bitten = true;
          if (dist < MOUSE.biteReach * this.size && Math.abs(angleDiff(Math.atan2(target.x - p.x, target.z - p.z), this.facing)) < 1.2) {
            prey.hurt(this.damage, p);
          }
        }
        if (this.timer > length) {
          this.cooldown = MOUSE.attackCooldown;
          this.go('chase');
        }
        break;
      }
      case 'stagger':
        if (this.timer > MOUSE.stagger) this.go('chase');
        break;
    }

    if (goal) {
      const way = this.steer(goal, dt);
      tmp.set(way.x - p.x, 0, way.z - p.z).normalize();
      this.turnTo(way, dt);
      const k = 1 - Math.exp(-10 * dt);
      this.velocity.x += (tmp.x * speed - this.velocity.x) * k;
      this.velocity.z += (tmp.z * speed - this.velocity.z) * k;
    } else {
      this.velocity.multiplyScalar(Math.exp(-8 * dt));
    }
    before.copy(p);
    p.addScaledVector(this.velocity, dt);
    p.y = this.world.collision.resolve(p, BODY, 0.8, 0.3);
    this.world.keepOut(p);
    const moved = Math.hypot(p.x - before.x, p.z - before.z);

    if (this.state !== 'attack') {
      const pace = moved / dt;
      this.animator.play(pace > 2.5 ? 'run' : pace > 0.4 ? 'walk' : 'idle');
    }
    this.animator.update(dt);
  }

  separate(other: Mouse): void {
    const dx = this.position.x - other.position.x;
    const dz = this.position.z - other.position.z;
    const d = Math.hypot(dx, dz);
    const min = MOUSE.radius * 2.2;
    if (d >= min || d === 0) return;
    const push = (min - d) / 2 / d;
    this.position.x += dx * push;
    this.position.z += dz * push;
    other.position.x -= dx * push;
    other.position.z -= dz * push;
  }

  dispose(): void {
    this.object.removeFromParent();
    for (const m of this.materials) m.dispose();
  }

  private steer(goal: THREE.Vector3, dt: number): THREE.Vector3 {
    const nav = this.world.nav;
    const p = this.position;
    if (!nav || nav.clear(p, goal)) {
      this.route.length = 0;
      return goal;
    }
    this.routeTimer -= dt;
    if (this.routeTimer <= 0 || !this.route.length) {
      this.route = nav.path(p, goal);
      this.routeTimer = 0.5;
    }
    while (this.route.length > 1 && nav.clear(p, this.route[1])) this.route.shift();
    if (this.route.length > 1 && Math.hypot(this.route[0].x - p.x, this.route[0].z - p.z) < 0.3) this.route.shift();
    return this.route[0] ?? goal;
  }

  private go(state: State): void {
    this.state = state;
    this.timer = 0;
    this.bitten = false;
  }

  private turnTo(target: THREE.Vector3, dt: number): void {
    this.facing = dampAngle(this.facing, Math.atan2(target.x - this.position.x, target.z - this.position.z), 10, dt);
    this.object.rotation.y = this.facing;
  }

  private lie(dt: number): void {
    this.deadTime += dt;
    this.velocity.multiplyScalar(Math.exp(-6 * dt));
    this.position.addScaledVector(this.velocity, dt);
    const fall = Math.min(1, this.deadTime / 0.35);
    this.object.rotation.z = (Math.PI / 2) * fall * fall;
    this.position.y = Math.sin(this.object.rotation.z) * 0.3;
    const fade = THREE.MathUtils.clamp((DEAD_FOR - this.deadTime) / 0.8, 0, 1);
    for (const m of this.materials) {
      m.transparent = fade < 1;
      m.opacity = fade;
    }
  }
}

export class Mice {
  private readonly list: Mouse[] = [];
  nav: NavGrid | null = null;
  private readonly forbidden: { center: THREE.Vector3; radius: number }[] = [];
  onAllDown: (() => void) | null = null;
  kills = 0;

  constructor(
    private readonly scene: THREE.Scene,
    readonly collision: CollisionSystem,
    private readonly combat: Combat,
    readonly sound: Sound,
  ) {}

  get alive(): number {
    return this.list.filter((m) => m.alive).length;
  }

  forbid(center: THREE.Vector3, radius: number): void {
    this.forbidden.push({ center, radius });
  }

  keepOut(p: THREE.Vector3): void {
    for (const f of this.forbidden) {
      const dx = p.x - f.center.x;
      const dz = p.z - f.center.z;
      const d = Math.hypot(dx, dz);
      const min = f.radius + BODY;
      if (d >= min || d === 0) continue;
      p.x = f.center.x + (dx / d) * min;
      p.z = f.center.z + (dz / d) * min;
    }
  }

  spawn(at: THREE.Vector3, alert = false, captain = false): Mouse {
    this.nav ??= new NavGrid(this.collision, BODY, (x, z) => this.forbidden.some((f) => Math.hypot(x - f.center.x, z - f.center.z) < f.radius + BODY));
    const mouse = new Mouse(at, alert, this, captain);
    this.list.push(mouse);
    this.scene.add(mouse.object);
    this.combat.add(mouse);
    return mouse;
  }

  update(dt: number, prey: Prey): void {
    for (const m of this.list) m.update(dt, prey);
    for (let i = 0; i < this.list.length; i++) {
      if (!this.list[i].alive) continue;
      for (let j = i + 1; j < this.list.length; j++) if (this.list[j].alive) this.list[i].separate(this.list[j]);
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      if (this.list[i].deadTime < DEAD_FOR) continue;
      this.list[i].dispose();
      this.list.splice(i, 1);
    }
  }

  died(mouse: Mouse): void {
    if (!mouse.captain) this.kills++;
    this.combat.remove(mouse);
    if (this.alive === 0) this.onAllDown?.();
  }

  clear(): void {
    for (const m of this.list) m.dispose();
    this.list.length = 0;
    this.nav = null;
    this.forbidden.length = 0;
    this.onAllDown = null;
  }
}
