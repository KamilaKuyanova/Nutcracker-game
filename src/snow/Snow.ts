import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SNOW } from '../config/balance';
import type { CollisionSystem } from '../systems/CollisionSystem';

interface Zone {
  position: THREE.Vector3;
  radius: number;
}

export interface SpotOptions {
  radius?: number;
  bridge?: number;
  plug?: boolean;
}

interface Spot extends Zone, Omit<SpotOptions, 'radius'> {
  name: string;
  yaw: number;
}

interface Wall {
  group: THREE.Group;
  box: THREE.Box3 | null;
  life: number;
  spot: string | null;
  bridge?: number;
  plug?: boolean;
}

interface Throw {
  ball: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  brick: THREE.Object3D;
  t: number;
}

interface Brick {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

const WALL = { width: 2.2, height: 1.4, depth: 0.7, ahead: 1.6 };
const PLUG = { width: 1.25, height: 1.05, depth: 0.45 };
const FLIGHT = 0.32;
const PUFFS = 96;
const tmp = new THREE.Vector3();

export class Snow {
  amount = 0;
  digging = false;
  onWall: ((spot: string | null) => void) | null = null;
  onMelt: (() => void) | null = null;

  private readonly drifts: Zone[] = [];
  private readonly heat: Zone[] = [];
  private readonly spots: Spot[] = [];
  private readonly walls: Wall[] = [];
  private readonly throws: Throw[] = [];
  private readonly bricks = new Map<string, THREE.BufferGeometry>();
  private readonly ray = new THREE.Ray();
  private readonly ball = new THREE.SphereGeometry(0.12, 10, 8);
  private readonly material = new THREE.MeshStandardMaterial({ color: 0xf2f7ff, roughness: 0.85 });
  private readonly shade = new THREE.MeshStandardMaterial({ color: 0xdde9f7, roughness: 0.9 });
  private readonly puffs: THREE.Points;
  private readonly puffVel = new Float32Array(PUFFS * 3);
  private readonly puffLife = new Float32Array(PUFFS);
  private puffClock = 0;
  private nextPuff = 0;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly collision: CollisionSystem,
  ) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUFFS * 3).fill(-999), 3));
    this.puffs = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.15, transparent: true, opacity: 0.9, depthWrite: false }));
    this.puffs.frustumCulled = false;
    scene.add(this.puffs);
  }

  addDrift(position: THREE.Vector3, radius: number): void {
    this.drifts.push({ position, radius });
  }

  addHeat(position: THREE.Vector3, radius: number): void {
    this.heat.push({ position, radius });
  }

  addSpot(name: string, position: THREE.Vector3, yaw: number, options: SpotOptions = {}): void {
    this.spots.push({ name, position, yaw, ...options, radius: options.radius ?? 1.6 });
  }

  onBridge(p: THREE.Vector3): boolean {
    return this.walls.some((w) => {
      if (!w.bridge) return false;
      const local = w.group.worldToLocal(tmp.copy(p));
      return Math.abs(local.x) < WALL.width / 2 && Math.abs(local.z) < w.bridge / 2;
    });
  }

  driftAt(p: THREE.Vector3): Zone | undefined {
    return this.drifts.find((d) => flat(p, d.position) < d.radius);
  }

  get full(): boolean {
    return this.amount >= SNOW.max;
  }

  update(dt: number, player: THREE.Vector3, digging: boolean): void {
    const drift = digging && !this.full ? this.driftAt(player) : undefined;
    this.digging = !!drift;
    if (drift) {
      this.amount = Math.min(SNOW.max, this.amount + SNOW.gatherRate * dt);
      this.throwPuffs(dt, player, drift.position);
    }
    this.movePuffs(dt);
    this.fly(dt);
    for (let i = this.walls.length - 1; i >= 0; i--) {
      const w = this.walls[i];
      if (!this.heat.some((h) => flat(w.group.position, h.position) < h.radius)) continue;
      w.life -= dt / SNOW.meltTime;
      w.group.scale.set(1, Math.max(0.05, w.life), 1);
      if (w.life > 0) continue;
      this.remove(w);
      this.walls.splice(i, 1);
      this.onMelt?.();
    }
  }

  build(from: THREE.Vector3, facing: number): boolean {
    if (this.amount < SNOW.wallCost) return false;
    const at = new THREE.Vector3(from.x + Math.sin(facing) * WALL.ahead, from.y, from.z + Math.cos(facing) * WALL.ahead);
    let spot: Spot | null = null;
    for (const s of this.spots) if (flat(at, s.position) < s.radius && (!spot || flat(at, s.position) < flat(at, spot.position))) spot = s;
    if (spot) at.copy(spot.position);

    const group = new THREE.Group();
    group.position.copy(at);
    group.rotation.y = spot ? spot.yaw : facing;
    const layout = spot?.bridge ? bridgeLayout(spot.bridge) : spot?.plug ? plugLayout() : wallLayout();
    layout.forEach((b, i) => {
      const brick = new THREE.Mesh(this.brick(b), i % 3 === 1 ? this.shade : this.material);
      brick.position.set(b.x, b.y, b.z);
      brick.rotation.y = (Math.random() - 0.5) * 0.05;
      brick.castShadow = brick.receiveShadow = true;
      group.add(brick);
    });
    this.scene.add(group);
    group.updateMatrixWorld(true);
    const box = spot?.bridge ? null : new THREE.Box3().setFromObject(group);
    if (box) this.collision.addBox(box);

    const hands = new THREE.Vector3(from.x, from.y + 1.2, from.z);
    const order = [...group.children].sort((a, b) => a.position.y - b.position.y || a.getWorldPosition(tmp).distanceTo(hands) - b.getWorldPosition(tmp).distanceTo(hands));
    const gap = Math.min(0.04, 0.9 / order.length);
    order.forEach((brick, i) => {
      brick.scale.setScalar(0);
      const ball = new THREE.Mesh(this.ball, this.material);
      ball.visible = false;
      this.scene.add(ball);
      this.throws.push({ ball, from: hands.clone(), to: brick.getWorldPosition(new THREE.Vector3()), brick, t: -i * gap / FLIGHT });
    });

    this.walls.push({ group, box, life: 1, spot: spot?.name ?? null, bridge: spot?.bridge, plug: spot?.plug });
    this.amount -= SNOW.wallCost;
    this.onWall?.(spot?.name ?? null);
    return true;
  }

  private fly(dt: number): void {
    for (let i = this.throws.length - 1; i >= 0; i--) {
      const f = this.throws[i];
      const was = f.t;
      f.t += dt / FLIGHT;
      if (f.t < 0) continue;
      if (f.t < 1) {
        const arc = 0.5 + f.from.distanceTo(f.to) * 0.12;
        f.ball.visible = true;
        f.ball.position.lerpVectors(f.from, f.to, f.t);
        f.ball.position.y += Math.sin(f.t * Math.PI) * arc;
        continue;
      }
      if (was < 1) {
        f.ball.removeFromParent();
        for (let k = 0; k < 3; k++) this.puff(f.to.x, f.to.y, f.to.z, rand(2), 1 + Math.random() * 1.5, rand(2), 0.35);
      }
      const k = Math.min(1, (f.t - 1) * FLIGHT / 0.15);
      f.brick.scale.setScalar(k < 1 ? 0.5 + k * 0.6 : 1);
      if (k >= 1) this.throws.splice(i, 1);
    }
  }

  spray(from: THREE.Vector3, facing: number, range: number, arc: number): void {
    for (let i = 0; i < 40; i++) {
      const a = facing + (Math.random() - 0.5) * arc;
      const speed = range * (2.2 + Math.random() * 1.6);
      this.puff(from.x + Math.sin(a) * 0.5, from.y + 0.6 + Math.random() * 0.5, from.z + Math.cos(a) * 0.5,
        Math.sin(a) * speed, 1.5 + Math.random() * 2, Math.cos(a) * speed, 0.45 + Math.random() * 0.2);
    }
  }

  private brick(b: Brick): THREE.BufferGeometry {
    const key = `${b.w.toFixed(2)}:${b.h.toFixed(2)}:${b.d.toFixed(2)}`;
    let g = this.bricks.get(key);
    if (!g) {
      g = new RoundedBoxGeometry(b.w, b.h, b.d, 2, Math.min(b.w, b.h, b.d) * 0.22);
      this.bricks.set(key, g);
    }
    return g;
  }

  private throwPuffs(dt: number, player: THREE.Vector3, drift: THREE.Vector3): void {
    this.puffClock -= dt;
    if (this.puffClock > 0) return;
    this.puffClock = 0.03;
    const dx = drift.x - player.x;
    const dz = drift.z - player.z;
    const len = Math.hypot(dx, dz) || 1;
    for (let k = 0; k < 2; k++) {
      this.puff(
        player.x + (dx / len) * 0.6 + rand(0.3), player.y + 0.3, player.z + (dz / len) * 0.6 + rand(0.3),
        rand(1.2) - (dx / len) * 0.8, 2 + Math.random() * 1.5, rand(1.2) - (dz / len) * 0.8, 0.7,
      );
    }
  }

  private puff(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number): void {
    const i = this.nextPuff;
    this.nextPuff = (i + 1) % PUFFS;
    (this.puffs.geometry.attributes.position as THREE.BufferAttribute).setXYZ(i, x, y, z);
    this.puffVel.set([vx, vy, vz], i * 3);
    this.puffLife[i] = life;
  }

  private movePuffs(dt: number): void {
    const pos = this.puffs.geometry.attributes.position as THREE.BufferAttribute;
    let alive = false;
    for (let i = 0; i < PUFFS; i++) {
      if (this.puffLife[i] <= 0) continue;
      alive = true;
      this.puffLife[i] -= dt;
      this.puffVel[i * 3 + 1] -= 9 * dt;
      pos.setXYZ(
        i,
        this.puffLife[i] > 0 ? pos.getX(i) + this.puffVel[i * 3] * dt : -999,
        pos.getY(i) + this.puffVel[i * 3 + 1] * dt,
        pos.getZ(i) + this.puffVel[i * 3 + 2] * dt,
      );
    }
    if (alive) pos.needsUpdate = true;
  }

  clear(): void {
    for (const w of this.walls) this.remove(w);
    this.walls.length = 0;
    for (const f of this.throws) f.ball.removeFromParent();
    this.throws.length = 0;
    this.drifts.length = 0;
    this.heat.length = 0;
    this.spots.length = 0;
  }

  shelters(a: THREE.Vector3, b: THREE.Vector3): boolean {
    return !!this.wallOn(a, b);
  }

  burn(a: THREE.Vector3, b: THREE.Vector3): boolean {
    const w = this.wallOn(a, b);
    if (!w) return false;
    this.wear(w, 0.34, b);
    return true;
  }

  chop(from: THREE.Vector3, facing: number, range: number, arc: number): boolean {
    const half = THREE.MathUtils.degToRad(arc) / 2;
    const w = this.walls.find((w) => {
      if (w.bridge || w.plug || !w.box) return false;
      const near = w.box.clampPoint(from, tmp);
      const d = Math.hypot(near.x - from.x, near.z - from.z);
      if (d > range) return false;
      let a = Math.atan2(near.x - from.x, near.z - from.z) - facing;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      return d < 0.4 || Math.abs(a) < half;
    });
    if (!w) return false;
    this.wear(w, 0.5, w.box!.clampPoint(from, new THREE.Vector3()));
    return true;
  }

  private wallOn(a: THREE.Vector3, b: THREE.Vector3): Wall | undefined {
    const length = a.distanceTo(b);
    this.ray.origin.copy(a);
    this.ray.direction.subVectors(b, a).normalize();
    return this.walls.find((w) => w.box && !w.bridge && (w.box.containsPoint(b) || (this.ray.intersectBox(w.box, tmp) && a.distanceTo(tmp) <= length)));
  }

  private wear(w: Wall, amount: number, at: THREE.Vector3): void {
    for (let k = 0; k < 10; k++) this.puff(at.x, at.y, at.z, rand(3), 1 + Math.random() * 2, rand(3), 0.5);
    w.life -= amount;
    w.group.scale.set(1, Math.max(0.05, w.life), 1);
    if (w.life > 0.01) return;
    this.remove(w);
    this.walls.splice(this.walls.indexOf(w), 1);
  }

  private remove(w: Wall): void {
    w.group.removeFromParent();
    if (w.box) this.collision.removeBox(w.box);
  }
}

function courses(width: number, rows: number, brick: number): { x: number; w: number; row: number }[] {
  const out: { x: number; w: number; row: number }[] = [];
  for (let row = 0; row < rows; row++) {
    for (let a = -width / 2 - (row % 2 ? brick / 2 : 0); a < width / 2; a += brick) {
      const l = Math.max(a, -width / 2);
      const r = Math.min(a + brick, width / 2);
      if (r - l > 0.12) out.push({ x: (l + r) / 2, w: r - l - 0.03, row });
    }
  }
  return out;
}

function wallLayout(): Brick[] {
  const h = WALL.height / 4;
  const bricks = courses(WALL.width, 4, 0.74).map(({ x, w, row }) => ({ x, y: row * h + h / 2, z: 0, w, h: h - 0.03, d: WALL.depth - 0.08 }));
  bricks.push({ x: 0, y: WALL.height + 0.05, z: 0, w: WALL.width + 0.06, h: 0.14, d: WALL.depth });
  return bricks;
}

function plugLayout(): Brick[] {
  const r = PLUG.width / 2;
  const h = 0.22;
  const inside = (x: number, y: number) => y < PLUG.height - r + Math.sqrt(Math.max(0, r * r - x * x)) - 0.04;
  return courses(PLUG.width, Math.ceil(PLUG.height / h), 0.4)
    .map(({ x, w, row }) => ({ x, y: row * h + h / 2, z: 0, w, h: h - 0.03, d: PLUG.depth }))
    .filter((b) => inside(Math.abs(b.x) + b.w / 4, b.y));
}

function bridgeLayout(length: number): Brick[] {
  const rows = Math.round(length / 0.5);
  const step = length / rows;
  const slabs = courses(WALL.width - 0.3, rows, 0.66).map(({ x, w, row }) => ({
    x, y: 0.08, z: -length / 2 + row * step + step / 2, w, h: 0.18, d: step - 0.04,
  }));
  for (let z = -length / 2 + 0.25; z < length / 2; z += 0.5) {
    for (const side of [-1, 1]) slabs.push({ x: side * (WALL.width / 2 - 0.08), y: 0.2, z, w: 0.26, h: 0.24, d: 0.44 });
  }
  return slabs;
}

function rand(spread: number): number {
  return (Math.random() - 0.5) * spread;
}

function flat(a: THREE.Vector3, b: THREE.Vector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
