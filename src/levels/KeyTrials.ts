import * as THREE from 'three';
import { KEY_MODELS, assetUrl, hasAsset } from '../config/assets';
import { placeCopy } from '../core/EnvironmentKit';
import type { LevelContext } from './Level';


export type KeyId = keyof typeof KEY_MODELS;

const POLYNYA = new THREE.Vector3(30, 0, -8.6);
const WATER_R = 4.2;
const FLOE_R = 1;
const BRIDGES = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);
const BRIDGE_LENGTH = WATER_R - FLOE_R + 0.8;
const SHORE = new THREE.Vector3(POLYNYA.x, 0, POLYNYA.z + WATER_R + 1.6);

const LANTERN = new THREE.Vector3(28, 0, -42);

const LINES = {
  water: 'Брр, вода ледяная! Построй мост — встань у края полыньи и нажми Q.',
  all: 'Ключ у тебя! Ворота крепости откроются — скорее туда!',
};

interface Key {
  id: KeyId;
  object: THREE.Group;
  beam: THREE.Mesh;
  ready: boolean;
}

export interface TrialKit {
  log: THREE.Object3D[];
  fire: THREE.Object3D | null;
  lantern: THREE.Object3D | null;
}

export class KeyTrials {
  private readonly keys: Key[] = [];
  private readonly mats = {
    beam: new THREE.MeshBasicMaterial({ color: 0xffd07a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }),
    water: new THREE.MeshStandardMaterial({ color: 0x1b4a63, roughness: 0.05, metalness: 0.2 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xcfe8f5, roughness: 0.3 }),
    floe: new THREE.MeshStandardMaterial({ color: 0xe4f3fb, roughness: 0.4 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffa640, emissiveIntensity: 3 }),
    flame: new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
  private soaked = 0;
  private polynya = false;

  constructor(
    private readonly ctx: LevelContext,
    private readonly root: THREE.Group,
    private readonly kit: TrialKit,
  ) {
    const { flags } = ctx;
    if (!flags.has('key:ice')) this.buildPolynya();
    this.buildLantern();
  }

  update(dt: number, time: number): void {
    const p = this.ctx.player.position;
    for (const k of this.keys) {
      k.object.rotation.y = time * 1.6;
      k.object.children[0].position.y = 1.1 + Math.sin(time * 2.4) * 0.12;
      if (k.ready && Math.hypot(p.x - k.object.position.x, p.z - k.object.position.z) < 1.3 && p.y < k.object.position.y + 2) this.take(k);
    }
    this.checkWater(dt);
  }

  dispose(): void {
    for (const m of Object.values(this.mats)) m.dispose();
  }


  private addKey(id: KeyId, at: THREE.Vector3, ready: boolean): Key {
    const object = new THREE.Group();
    object.position.copy(at);
    const key = new THREE.Group();
    void this.loadKey(id, key);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 40, 12, 1, true), this.mats.beam);
    beam.position.y = 20;
    object.add(key, beam);
    this.root.add(object);
    const k = { id, object, beam, ready };
    this.keys.push(k);
    return k;
  }

  private async loadKey(id: KeyId, holder: THREE.Group): Promise<void> {
    const url = KEY_MODELS[id];
    const inst = hasAsset(url) ? await this.ctx.loader.instantiate(assetUrl(url)) : null;
    if (!inst) {
      console.warn(`[Ключи] нет модели ${url}`);
      return;
    }
    const model = inst.root;
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    if (size.x > size.y && size.x >= size.z) model.rotation.z = Math.PI / 2;
    else if (size.z > size.y) model.rotation.x = Math.PI / 2;
    const box = new THREE.Box3().setFromObject(model);
    model.scale.multiplyScalar(1 / (box.max.y - box.min.y));
    box.setFromObject(model);
    model.position.sub(box.getCenter(new THREE.Vector3()));
    model.traverse((o) => {
      const mesh = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.material.metalness = Math.min(mesh.material.metalness, 0.35);
    });
    holder.add(model);
  }

  private take(k: Key): void {
    const { flags, sound, say } = this.ctx;
    k.ready = false;
    k.object.removeFromParent();
    this.keys.splice(this.keys.indexOf(k), 1);
    flags.add(`key:${k.id}`);
    sound.play('key');
    flags.add('gateOpen');
    say(LINES.all);
  }


  private buildPolynya(): void {
    const { snow, mice } = this.ctx;
    const water = new THREE.Mesh(new THREE.CircleGeometry(WATER_R, 40), this.mats.water);
    water.rotation.x = -Math.PI / 2;
    water.position.set(POLYNYA.x, 0.05, POLYNYA.z);
    const rim = new THREE.Mesh(new THREE.RingGeometry(WATER_R, WATER_R + 0.35, 40), this.mats.rim);
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(POLYNYA.x, 0.055, POLYNYA.z);
    const floe = new THREE.Mesh(new THREE.CylinderGeometry(FLOE_R, FLOE_R * 1.1, 0.14, 20), this.mats.floe);
    floe.position.set(POLYNYA.x, 0.07, POLYNYA.z);
    water.receiveShadow = floe.receiveShadow = true;
    this.root.add(water, rim, floe);
    this.polynya = true;

    const mid = (WATER_R + FLOE_R) / 2;
    for (const a of BRIDGES) {
      const at = new THREE.Vector3(POLYNYA.x + Math.sin(a) * mid, 0, POLYNYA.z + Math.cos(a) * mid);
      snow.addSpot('polynya', at, a, { radius: 2.2, bridge: BRIDGE_LENGTH });
    }
    mice.forbid(POLYNYA, WATER_R);
    this.addKey('ice', POLYNYA, true);

    mice.spawn(new THREE.Vector3(POLYNYA.x + 5, 0, POLYNYA.z + 7));
    mice.spawn(new THREE.Vector3(POLYNYA.x - 5, 0, POLYNYA.z + 6.5));
  }

  private checkWater(dt: number): void {
    if (!this.polynya) return;
    const { player, snow, say } = this.ctx;
    this.soaked = Math.max(0, this.soaked - dt);
    const p = player.position;
    const d = Math.hypot(p.x - POLYNYA.x, p.z - POLYNYA.z);
    if (!player.grounded || d > WATER_R - 0.3 || d < FLOE_R || snow.onBridge(p)) return;
    player.hurt(10, POLYNYA);
    player.teleport(SHORE, 0);
    if (this.soaked === 0) say(LINES.water);
    this.soaked = 6;
  }


  private buildLantern(): void {
    const { collision } = this.ctx;
    const post = this.kit.lantern ? placeCopy(this.kit.lantern) : new THREE.Group();
    post.scale.multiplyScalar(1.5);
    post.position.copy(LANTERN);
    this.root.add(post);
    const height = new THREE.Box3().setFromObject(post).max.y || 5;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), this.mats.lamp);
    lamp.position.set(LANTERN.x, height * 0.86, LANTERN.z);
    this.root.add(lamp);
    collision.addBox(new THREE.Box3(new THREE.Vector3(LANTERN.x - 0.3, 0, LANTERN.z - 0.3), new THREE.Vector3(LANTERN.x + 0.3, height, LANTERN.z + 0.3)));
  }
}

