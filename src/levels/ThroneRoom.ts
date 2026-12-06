import * as THREE from 'three';
import { MARIE_ROOM_MODEL, THRONE_ROOM_MODEL, assetUrl, hasAsset } from '../config/assets';
import { disposeObject } from '../core/AssetLoader';
import { KingBoss } from '../enemies/KingBoss';
import { THRONE } from '../story/script';
import type { Line } from '../story/speakers';
import { addDrifts, loadInterior, torch } from './interior';
import type { Level, LevelContext, LevelExit } from './Level';
import { splitStar } from './MarieRoom';

const SCALE = 0.1;
const FLOOR = 16.8;
const NOTICE = 14;
const SHOT_TIME = 6;
const KING_AT = new THREE.Vector3(0, 1.28, -3.75);
const KING_FACE = new THREE.Vector3(0, 3.4, -3.75);
const PICKUP = 1.6;
// Звезду должно быть видно издалека, даже в тёмном зале и с камеры за спиной героя
const STAR_SIZE = 1.5;

function starGlow(): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255, 240, 190, 0.9)');
  r.addColorStop(0.35, 'rgba(255, 200, 90, 0.35)');
  r.addColorStop(1, 'rgba(255, 180, 60, 0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
  );
  sprite.scale.setScalar(STAR_SIZE * 2.6);
  return sprite;
}

const MEETING: Line[] = [
  { who: 'king', text: 'Деревянная кукла в моём тронном зале? Мыши, вы только поглядите!' },
  { who: 'nutcracker', text: 'Верни звезду Мари, и я уйду с миром.' },
  { who: 'king', text: 'Звезда моя! Без неё снег растает, и зима станет вечной мышиной ночью. К бою!' },
];

const PHASE_LINES: Record<number, string> = {
  2: 'Он бросает огонь! Поставь снежную стену — Q, огонь в ней застрянет.',
  3: 'Кольцо огня! Прыгай через него или прячься за стеной!',
};

const DRIFTS = [
  new THREE.Vector3(-3.5, 0, 3.3),
  new THREE.Vector3(3.5, 0, 3.3),
  new THREE.Vector3(-3.4, 0, 12.6),
  new THREE.Vector3(3.4, 0, 12.6),
];

export class ThroneRoom implements Level {
  readonly name = 'Тронный зал';
  readonly spawn = new THREE.Vector3(0, 0, 12);
  readonly spawnYaw = 0;
  readonly snow = false;
  readonly exits: LevelExit[] = [];
  readonly arrivals = { castle: { position: new THREE.Vector3(0, 0, 12), yaw: 0 } };
  readonly points = { throne: new THREE.Vector3(0, 0, -4.6) };

  private readonly root = new THREE.Group();
  private ctx!: LevelContext;
  private glow: THREE.PointLight | null = null;
  private boss: KingBoss | null = null;
  private star: THREE.Object3D | null = null;
  private starLight: THREE.PointLight | null = null;
  private starTime = 0;
  private greeted = false;

  async build(ctx: LevelContext): Promise<void> {
    this.ctx = ctx;
    ctx.scene.add(this.root);
    ctx.scene.fog = null;
    ctx.scene.background = new THREE.Color(0x0b0708);

    const room = await loadInterior(ctx, THRONE_ROOM_MODEL, SCALE, FLOOR, /Chandelier|Windows|Flag|Wall_Beam|Carpet/);
    if (!room) return;
    this.root.add(room.model);

    this.root.add(new THREE.HemisphereLight(0xffe2c4, 0x2a1810, 1.3));
    const windows = new THREE.DirectionalLight(0xd8c8ff, 0.8);
    windows.position.set(-6, 10, 4);
    this.root.add(windows);
    this.root.add(torch(-3.5, 2.2, 6), torch(3.5, 2.2, 6));
    this.glow = new THREE.PointLight(0xff4a3a, 25, 10, 1.6);
    this.glow.position.set(0, 3.5, -3);
    this.root.add(this.glow);

    const exit: LevelExit = { position: new THREE.Vector3(0, 0, room.box.max.z - 1), radius: 1.6, prompt: 'E — вернуться в коридор', to: 'castle' };
    this.exits.push(exit);

    await addDrifts(ctx, this.root, DRIFTS);

    if (ctx.flags.has('kingDown')) {
      if (!ctx.flags.has('starBack')) await this.dropStar(this.points.throne.clone().setY(1.3));
      return;
    }
    const boss = new KingBoss(ctx, KING_AT.clone());
    this.boss = boss;
    this.root.add(boss.root, boss.effects);
    boss.onPhase = (phase) => ctx.say(PHASE_LINES[phase]);
    boss.onDown = () => {
      ctx.flags.add('kingDown');
      exit.requires = undefined;
      void this.dropStar(boss.position.clone().setY(boss.position.y + 0.2));
    };
  }

  private async dropStar(at: THREE.Vector3): Promise<void> {
    const inst = hasAsset(MARIE_ROOM_MODEL) ? await this.ctx.loader.instantiate(assetUrl(MARIE_ROOM_MODEL)) : null;
    const mesh = inst && splitStar(inst.root);
    if (!mesh) {
      this.ctx.flags.add('starBack');
      return;
    }
    const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
    mat.emissive.setHex(0xffc94a);
    mat.emissiveIntensity = 1.4;
    mesh.material = mat;
    mesh.removeFromParent();
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(-Math.PI / 2, 0, 0);
    const size = new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3());
    mesh.scale.setScalar(STAR_SIZE / Math.max(size.x, size.y, size.z));
    this.star = new THREE.Group().add(mesh, starGlow());
    this.star.position.copy(at).y += 1.5;
    this.starLight = new THREE.PointLight(0xffd36a, 30, 10, 1.6);
    this.star.add(this.starLight);
    this.root.add(this.star);
    this.ctx.sound.play('key');
    this.ctx.say('Звезда! Подойди и возьми её, Щелкунчик!');
  }

  cinematic(shot: number, t: number, camera: THREE.PerspectiveCamera): void {
    const k = THREE.MathUtils.smootherstep(t, 0, SHOT_TIME);
    const hero = this.ctx.player.position;
    const look = new THREE.Vector3();
    if (!this.ctx.flags.has('starBack')) {
      if (shot === 0) {
        camera.position.set(0, 2.2, 13 - k * 5);
        look.set(0, 2, -3.75);
      } else if (shot === 1) {
        camera.position.set(1.7 - k * 0.6, 2.2 + k * 0.3, -1.3 - k * 0.8);
        look.copy(KING_FACE);
      } else {
        camera.position.set(hero.x + 0.9, hero.y + 2, hero.z + 2.6 - k * 0.6);
        look.copy(KING_FACE).y -= 0.6;
      }
      camera.position.x += Math.sin(t * 0.7) * 0.05;
    } else {
      const fallen = this.boss?.position ?? KING_AT;
      const star = this.star;
      if (star) {
        star.scale.setScalar(1);
        star.position.set(hero.x, hero.y + 2.9 + Math.sin(t * 2) * 0.05, hero.z);
        if (this.starLight) this.starLight.intensity = 40;
      }
      if (shot === 0) {
        camera.position.set(fallen.x + 3 - k, 4 - k * 0.5, fallen.z + 3 - k);
        look.copy(fallen);
      } else if (shot === 1) {
        const a = 0.4 + k * 0.8;
        camera.position.set(hero.x + Math.sin(a) * 2.4, hero.y + 1.8, hero.z + Math.cos(a) * 2.4);
        look.set(hero.x, hero.y + 1.7, hero.z);
      } else {
        const back = shot === 2 ? k : 1 + k * 0.5;
        camera.position.set(hero.x, hero.y + 2.5 + back * 3, hero.z + 3 + back * 5);
        look.set(hero.x, hero.y + 1.8, hero.z);
      }
    }
    camera.lookAt(look);
  }

  bossHealth(): number | null {
    return this.boss?.started && this.boss.alive ? this.boss.health : null;
  }

  update(dt: number, time: number, hero: THREE.Vector3): void {
    if (this.glow) this.glow.intensity = (this.boss?.alive ? 25 : 8) + Math.sin(time * 1.7) * 6;
    const boss = this.boss;
    if (boss) {
      if (!boss.started && Math.hypot(hero.x - boss.position.x, hero.z - boss.position.z) < NOTICE) {
        if (!this.ctx.flags.has('talked:king')) {
          if (!this.greeted) this.ctx.cutscene(THRONE, 'alarm', () => this.ctx.talk(MEETING));
          this.greeted = true;
        } else {
          boss.start();
          const exit = this.exits[0];
          exit.requires = 'kingDown';
          exit.locked = 'Двери заперты, пока король на ногах';
        }
      }
      boss.update(dt);
    }
    if (this.star) this.floatStar(dt, time, hero);
  }

  private floatStar(dt: number, time: number, hero: THREE.Vector3): void {
    const star = this.star!;
    star.rotation.y += dt * 1.5;
    if (this.ctx.flags.has('starBack')) return;
    if (this.starTime === 0) {
      star.position.y += Math.sin(time * 2) * 0.003;
      if (Math.hypot(hero.x - star.position.x, hero.z - star.position.z) < PICKUP) {
        this.starTime = dt;
        this.ctx.sound.play('key', { rate: 1.2 });
      }
      return;
    }
    this.starTime += dt;
    star.position.lerp(new THREE.Vector3(hero.x, hero.y + 1.4, hero.z), 1 - Math.exp(-4 * dt));
    star.scale.setScalar(Math.max(0.01, 1 - this.starTime / 1.2));
    if (this.starLight) this.starLight.intensity = 30 + this.starTime * 60;
    if (this.starTime > 1.2 && !this.ctx.flags.has('starBack')) this.ctx.flags.add('starBack');
  }

  dispose(): void {
    this.root.removeFromParent();
    disposeObject(this.root);
  }
}
