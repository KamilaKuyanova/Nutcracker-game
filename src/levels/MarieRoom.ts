import * as THREE from 'three';
import type { Level, LevelArrival, LevelContext, LevelExit, LevelId, Talker, Usable } from './Level';
import { baursaks, dombra } from './secrets';
import { Marie } from '../characters/Marie';
import { TrainingDummy } from '../combat/TrainingDummy';
import { disposeObject } from '../core/AssetLoader';
import { assetUrl, FOREST_SLOTS, hasAsset, MARIE_ROOM_MODEL } from '../config/assets';
import type { Mice } from '../enemies/Mice';

const HIDDEN = (name: string) => name === 'Panel_33' || /^Plane/.test(name);

const STAR_FROM = -352;

const S = 1 / 1.8;

const DUMMY_AT = new THREE.Vector3(-2.8, 0, 1.7);
const DRIFT_AT = new THREE.Vector3(6.5, 0, -6.5);
const HOLE_Z = -3.3;
const MARIE_AT = new THREE.Vector3(1.4, 0, 3.6);
const BAURSAKS_AT = new THREE.Vector3(-4.3, 0, -2.4);
const DOMBRA_AT = new THREE.Vector3(3.9, 0, -9.7);

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SHOTS = [
  { from: v(-7, 4.6, 10.5), to: v(-4, 3, 10), lookFrom: v(4, 2.4, 1), lookTo: v(1, 1.3, 4.5) },
  { from: v(4.6, 5.2, 7.4), to: v(5.8, 6, 5.8), lookFrom: v(8.9, 5.7, 2.6), lookTo: v(8.9, 6, 2.6) },
  { from: v(-1.8, 0.4, 1.6), to: v(-1.1, 0.7, 2.6), lookFrom: v(0, 1.4, 6.1), lookTo: v(0, 1.2, 6.1) },
  { from: v(2.5, 4.6, 7.5), to: v(-0.8, 3.2, -2), lookFrom: v(8.9, 6.6, 2.6), lookTo: v(0.6, 2.5, -10) },
];
const SHOT_TIME = 6.5;
const FLIGHT_TIME = 3.6;

export class MarieRoom implements Level {
  readonly name = 'Комната Мари';
  readonly spawn = new THREE.Vector3(0, 0, 11 * S);
  readonly spawnYaw = 0;
  readonly menuShot = { hero: v(-2.7, 0, -2.9), camera: v(1.7, 2, 1.3), look: v(-5.8, 0.5, -5.8) };
  readonly snow = false;
  readonly talkers: Talker[] = [];
  readonly usables: Usable[] = [];
  readonly exits: LevelExit[] = [];
  readonly shots = SHOTS.length;
  readonly arrivals: Partial<Record<LevelId, LevelArrival>> = {};

  private readonly root = new THREE.Group();
  private fireLight: THREE.PointLight | null = null;
  private star: THREE.Mesh | null = null;
  private flags = new Set<string>();
  private dummy: TrainingDummy | null = null;
  private readonly materials: THREE.Material[] = [];
  private hemi: THREE.HemisphereLight | null = null;
  private key: THREE.DirectionalLight | null = null;
  private readonly moon = new THREE.DirectionalLight(0xa8bcff, 0);
  private starLight: THREE.PointLight | null = null;
  private night = 0;
  private readonly look = new THREE.Vector3();
  private flight: THREE.QuadraticBezierCurve3 | null = null;
  private mice: Mice | null = null;
  private readonly breach = new THREE.Vector3();
  private holeGlow: THREE.Group | null = null;
  private fighting = false;
  private marie: Marie | null = null;

  async build(ctx: LevelContext): Promise<void> {
    const { scene, collision, loader, quality } = ctx;
    this.flags = ctx.flags;
    this.mice = ctx.mice;
    scene.add(this.root);
    scene.fog = null;
    scene.background = new THREE.Color(0x120c08);

    const inst = hasAsset(MARIE_ROOM_MODEL) ? await loader.instantiate(assetUrl(MARIE_ROOM_MODEL)) : null;
    if (!inst) {
      console.warn(`[Комната Мари] нет модели ${MARIE_ROOM_MODEL}`);
      return;
    }
    const model = inst.root;
    model.scale.setScalar(S);
    model.traverse((o) => {
      if (HIDDEN(o.name)) o.visible = false;
    });
    const hidden: THREE.Object3D[] = [];
    model.traverse((o) => {
      if (!o.visible) hidden.push(o);
    });
    for (const o of hidden) o.removeFromParent();

    this.star = splitStar(model);
    if (this.star) {
      const mat = (this.star.material as THREE.MeshStandardMaterial).clone();
      mat.emissive.setHex(0xffc94a);
      mat.emissiveIntensity = 0;
      this.star.material = mat;
      this.materials.push(mat);
      this.starLight = new THREE.PointLight(0xffd36a, 0, 9, 1.6);
      this.root.add(this.starLight);
    }

    this.root.add(model);
    model.updateMatrixWorld(true);
    const floor = model.getObjectByName('InteriorFloor_Art_1_27');
    const floorBox = new THREE.Box3().setFromObject(floor ?? model);
    model.position.y -= floorBox.max.y;
    model.updateMatrixWorld(true);
    const room = new THREE.Box3().setFromObject(model);

    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });

    this.buildMissingWalls(room, collision);
    const fireplace = model.getObjectByName('Fireplace_Art_1_5');
    const fire = fireplace ? new THREE.Box3().setFromObject(fireplace).getCenter(new THREE.Vector3()) : room.getCenter(new THREE.Vector3());
    this.buildLights(room, quality, fire);

    const diorama = model.getObjectByName('ChristmasDiorama_38') ?? model;
    for (const part of diorama.children) {
      if (part.name === 'InteriorFloor_Art_1_27') continue;
      collision.addFootprint(part, true, 0.5, 0.3);
    }
    collision.bounds.set(new THREE.Vector2(room.min.x + 0.6, room.min.z + 0.6), new THREE.Vector2(room.max.x - 0.6, room.max.z - 0.6));

    const door = model.getObjectByName('Door_Art_25');
    if (door) {
      const c = new THREE.Box3().setFromObject(door).getCenter(new THREE.Vector3());
      this.exits.push({
        position: new THREE.Vector3(c.x, 0, c.z + 1.4),
        radius: 1.8,
        prompt: 'E — выйти в зимний лес',
        to: 'forest',
        requires: 'miceDown',
        locked: 'Сначала заделай мышиную нору',
      });
      this.arrivals.forest = { position: new THREE.Vector3(c.x, 0, c.z + 3.9), yaw: Math.PI };
      this.breach.set(c.x, 0, c.z + 1.6);
    }

    ctx.snow.addHeat(fire, 4.5);
    this.buildHole(room, ctx);
    await this.buildDrift(ctx);
    if (!this.flags.has('dummyDown')) this.buildDummy(ctx);

    this.marie = new Marie(MARIE_AT, Math.atan2(this.spawn.x - MARIE_AT.x, this.spawn.z - MARIE_AT.z));
    if (this.marie) {
      this.root.add(this.marie.root);
      collision.addBox(new THREE.Box3().setFromCenterAndSize(MARIE_AT.clone().setY(0.7), new THREE.Vector3(0.6, 1.4, 0.6)));
      this.talkers.push({ who: 'marie', position: MARIE_AT, radius: 2.2, prompt: 'E — поговорить с Мари' });
    }
    if (!this.flags.has('secret:baursak')) this.usables.push(baursaks(ctx, this.root, BAURSAKS_AT));
    this.usables.push(dombra(ctx, this.root, DOMBRA_AT, 0));
  }

  private buildDummy({ combat, collision, flags, sound }: LevelContext): void {
    const dummy = new TrainingDummy(DUMMY_AT);
    const box = new THREE.Box3().setFromCenterAndSize(DUMMY_AT.clone().setY(0.9), new THREE.Vector3(0.7, 1.8, 0.7));
    collision.addBox(box);
    dummy.onDown = () => {
      sound.squeak();
      flags.add('dummyDown');
      collision.removeBox(box);
    };
    combat.add(dummy);
    this.root.add(dummy.object);
    this.dummy = dummy;
  }

  private async buildDrift({ loader, snow }: LevelContext): Promise<void> {
    const url = FOREST_SLOTS.snowdrift.files[0];
    const inst = hasAsset(url) ? await loader.instantiate(assetUrl(url)) : null;
    if (inst) {
      const size = new THREE.Box3().setFromObject(inst.root).getSize(new THREE.Vector3());
      inst.root.scale.setScalar(3 / Math.max(size.x, size.z));
      inst.root.position.copy(DRIFT_AT);
      inst.root.traverse((o) => (o.receiveShadow = true));
      this.root.add(inst.root);
    }
    snow.addDrift(DRIFT_AT, 2.4);
  }

  private buildHole(room: THREE.Box3, { snow }: LevelContext): void {
    const outline = (w: number, h: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0);
      s.lineTo(-w / 2, h - w / 2);
      s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
      s.lineTo(w / 2, 0);
      return s;
    };
    const arch = (w: number, h: number) => new THREE.ShapeGeometry(outline(w, h), 12);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 1 });
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x050302 });
    this.materials.push(rimMat, holeMat);
    const x = room.max.x - 0.06;
    for (const [geo, mat, dx] of [[arch(1.1, 1.35), rimMat, 0], [arch(0.85, 1.2), holeMat, 0.005]] as const) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x - dx, -0.4, HOLE_Z);
      m.rotation.y = -Math.PI / 2;
      this.root.add(m);
    }
    snow.addSpot('hole', new THREE.Vector3(x - 0.26, 0, HOLE_Z), Math.PI / 2, { radius: 2.6, plug: true });

    const glow = new THREE.Group();
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffb45a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff4a2a });
    this.materials.push(haloMat, eyeMat);
    const ring = outline(1.6, 1.75);
    ring.holes.push(outline(0.85, 1.2));
    const halo = new THREE.Mesh(new THREE.ShapeGeometry(ring, 12), haloMat);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), eyeMat);
      eye.position.set(side * 0.1, 0.45, -0.02);
      eye.scale.y = 0.6;
      glow.add(eye);
    }
    const light = new THREE.PointLight(0xffa850, 2.5, 4, 1.5);
    light.position.set(0, 0.9, 0.6);
    glow.add(halo, light);
    glow.position.set(x - 0.03, -0.4, HOLE_Z);
    glow.rotation.y = -Math.PI / 2;
    this.root.add(glow);
    this.holeGlow = glow;
  }

  private buildMissingWalls(room: THREE.Box3, collision: LevelContext['collision']): void {
    const h = room.max.y;
    const t = 0.35;
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x5b7a52, roughness: 0.9 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4524, roughness: 0.8 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0x7e1c17, roughness: 0.85 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.9, side: THREE.DoubleSide });
    this.materials.push(wallMat, woodMat, redMat, ceilMat);

    const add = (w: number, hh: number, d: number, x: number, y: number, z: number, mat: THREE.Material, block = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      this.root.add(m);
      if (block) collision.addObject(m, true);
      return m;
    };
    const w = room.max.x - room.min.x;
    const d = room.max.z - room.min.z;
    const cx = (room.min.x + room.max.x) / 2;
    const cz = (room.min.z + room.max.z) / 2;
    for (const side of ['right', 'front'] as const) {
      const alongX = side === 'front';
      const len = alongX ? w : d;
      const px = alongX ? cx : room.max.x + t / 2;
      const pz = alongX ? room.max.z + t / 2 : cz;
      const sx = alongX ? len + t : t;
      const sz = alongX ? t : len + t;
      add(sx, h, sz, px, h / 2, pz, wallMat, true);
      const inset = 0.05;
      const ix = alongX ? px : px - inset;
      const iz = alongX ? pz - inset : pz;
      add(sx, 1.2, sz, ix, 0.6, iz, redMat);
      add(sx, 0.28, sz, ix - (alongX ? 0 : 0.02), 1.33, iz - (alongX ? 0.02 : 0), woodMat);
      add(sx, 0.22, sz, ix - (alongX ? 0 : 0.02), h * 0.62, iz - (alongX ? 0.02 : 0), woodMat);
    }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w + t * 2, d + t * 2), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(cx, h, cz);
    this.root.add(ceil);
    collision.blockers.push(ceil);
  }

  private buildLights(room: THREE.Box3, quality: 'low' | 'high', fire: THREE.Vector3): void {
    this.hemi = new THREE.HemisphereLight(0xffe7c9, 0x3a2414, 1.55);
    this.root.add(this.hemi);
    const key = new THREE.DirectionalLight(0xffe2b8, 1.25);
    this.key = key;
    key.position.set(room.max.x - 2, room.max.y * 0.9, room.max.z - 2);
    key.target.position.set((room.min.x + room.max.x) / 2, 0, (room.min.z + room.max.z) / 2);
    key.castShadow = true;
    const size = quality === 'high' ? 2048 : 1024;
    key.shadow.mapSize.set(size, size);
    const cam = key.shadow.camera;
    const half = Math.max(room.max.x - room.min.x, room.max.z - room.min.z) * 0.62;
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.near = 0.5;
    cam.far = room.max.y * 4;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.04;
    this.root.add(key, key.target);
    this.moon.position.set(0, 6, -12);
    this.moon.target.position.copy(this.spawn);
    this.root.add(this.moon, this.moon.target);

    this.fireLight = new THREE.PointLight(0xff8a3a, 30, 15, 1.6);
    this.fireLight.position.set(fire.x + 1.4, 1.2, fire.z + 1.4);
    this.root.add(this.fireLight);
  }

  private startFight(): void {
    const mice = this.mice;
    if (!mice) return;
    this.fighting = true;
    const b = this.breach;
    mice.spawn(new THREE.Vector3(b.x - 0.8, 0, b.z + 0.5), true);
    mice.spawn(new THREE.Vector3(b.x + 0.8, 0, b.z + 0.4), true);
    mice.sound.squeak();
    mice.onAllDown = () => this.flags.add('miceDown');
    if (this.exits[0]) this.exits[0].locked = 'Сначала прогони мышей';
  }

  update(dt: number, time: number, playerPos: THREE.Vector3): void {
    this.dummy?.update(dt);
    this.marie?.update(dt, playerPos);
    if (!this.fighting && this.flags.has('wall:hole') && !this.flags.has('miceDown')) this.startFight();
    if (this.holeGlow) {
      const open = !this.flags.has('wall:hole');
      this.holeGlow.visible = open;
      const halo = this.holeGlow.children[2] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      halo.material.opacity = 0.22 + Math.sin(time * 2.5) * 0.12;
      const blink = time % 3.2 < 0.14 ? 0.08 : 0.6;
      this.holeGlow.children[0].scale.y = this.holeGlow.children[1].scale.y = blink;
    }
    const stolen = this.flags.has('starStolen');
    if (stolen && this.star) this.star.visible = false;
    if (stolen) this.night = 0;
    if (this.hemi && this.key) {
      this.hemi.intensity = 1.55 - this.night * 0.5;
      this.hemi.color.setHex(0xffe7c9).lerp(NIGHT, this.night);
      this.key.intensity = 1.25 - this.night * 0.45;
      this.moon.intensity = this.night * 1.6;
    }
    if (this.fireLight) this.fireLight.intensity = 30 + (Math.sin(time * 9) * 3 + Math.sin(time * 23) * 2) * (1 + this.night * 2);
  }

  cinematic(shot: number, t: number, camera: THREE.PerspectiveCamera): void {
    const s = SHOTS[Math.min(shot, SHOTS.length - 1)];
    const k = THREE.MathUtils.smootherstep(t, 0, SHOT_TIME);
    camera.position.lerpVectors(s.from, s.to, k);
    this.look.lerpVectors(s.lookFrom, s.lookTo, k);
    this.night = shot < 2 ? 0 : Math.min(1, shot === 2 ? t / 2 : 1);

    const star = this.star;
    if (star && this.starLight) {
      const glow = shot === 1 ? Math.min(1, t / 1.5) * (0.8 + Math.sin(t * 5) * 0.2) : shot === 3 ? 1 : 0.15;
      (star.material as THREE.MeshStandardMaterial).emissiveIntensity = glow * 3;
      star.getWorldPosition(this.starLight.position);
      this.starLight.intensity = glow * 12;
      if (shot === 1) star.rotation.z = Math.sin(t * 1.3) * 0.5;
    }
    if (shot === 2 && t < SHOT_TIME) {
      const beat = (t % 0.5) / 0.5;
      camera.position.x += Math.sin(t * 70) * 0.025 * (1 - beat);
    }
    if (shot === 3 && star) this.flyStar(star, t);
    camera.lookAt(this.look);
  }

  private flyStar(star: THREE.Mesh, t: number): void {
    if (!this.flight) {
      this.root.attach(star);
      const from = star.position.clone();
      this.flight = new THREE.QuadraticBezierCurve3(from, new THREE.Vector3(5, 7.8, -3), new THREE.Vector3(0.6, 2.6, -10.3));
    }
    const k = Math.min(1, t / FLIGHT_TIME);
    this.flight.getPoint(THREE.MathUtils.smoothstep(k, 0, 1), star.position);
    star.rotateOnWorldAxis(UP, 0.15);
    star.visible = k < 1;
    this.look.copy(star.position);
  }

  dispose(): void {
    this.dummy?.dispose();
    this.star?.removeFromParent();
    this.root.removeFromParent();
    disposeObject(this.root);
    for (const m of this.materials) m.dispose();
  }
}

export function splitStar(model: THREE.Object3D): THREE.Mesh | null {
  const tree = model.getObjectByName('XmasTree_Art_1_23')?.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined;
  const index = tree?.geometry.index;
  if (!tree || !index) return null;

  const pos = tree.geometry.attributes.position;
  const body: number[] = [];
  const star: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    const b = index.getX(i + 1);
    const c = index.getX(i + 2);
    const top = Math.min(pos.getZ(a), pos.getZ(b), pos.getZ(c));
    (top < STAR_FROM ? star : body).push(a, b, c);
  }
  if (!star.length) return null;

  const starGeo = tree.geometry.clone();
  starGeo.setIndex(star);
  tree.geometry = tree.geometry.clone();
  tree.geometry.setIndex(body);
  const box = new THREE.Box3();
  for (const i of star) box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, i));
  const center = box.getCenter(new THREE.Vector3());
  starGeo.translate(-center.x, -center.y, -center.z);
  const mesh = new THREE.Mesh(starGeo, tree.material);
  mesh.position.copy(center);
  tree.add(mesh);
  return mesh;
}

const NIGHT = new THREE.Color(0x7d8fd6);
const UP = new THREE.Vector3(0, 1, 0);
