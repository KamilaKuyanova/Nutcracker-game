import * as THREE from 'three';
import { CASTLE_HALLWAY_MODEL } from '../config/assets';
import { disposeObject } from '../core/AssetLoader';
import type { Mouse } from '../enemies/Mice';
import { addDrifts, loadInterior, torch } from './interior';
import type { Level, LevelContext, LevelExit } from './Level';

const SCALE = 0.03;
const GUARDS = [new THREE.Vector3(-1.4, 0, 0), new THREE.Vector3(0.4, 0, -1), new THREE.Vector3(-1.6, 0, -14), new THREE.Vector3(0.6, 0, -14)];
const CAPTAIN_AT = new THREE.Vector3(-0.5, 0, -17);

export class CastleHallway implements Level {
  readonly name = 'Коридор замка';
  readonly spawn = new THREE.Vector3(-0.5, 0, 10.5);
  readonly spawnYaw = 0;
  readonly snow = false;
  readonly exits: LevelExit[] = [];
  readonly arrivals = {
    forest: { position: new THREE.Vector3(-0.5, 0, 10.5), yaw: 0 },
    throne: { position: new THREE.Vector3(-0.5, 0, -21), yaw: Math.PI },
  };
  readonly points = { end: new THREE.Vector3(-0.5, 0, -22) };

  private readonly root = new THREE.Group();
  private ctx!: LevelContext;
  private captain: Mouse | null = null;
  private warned = false;

  async build(ctx: LevelContext): Promise<void> {
    this.ctx = ctx;
    ctx.scene.add(this.root);
    ctx.scene.fog = new THREE.Fog(0x0d0a08, 12, 34);
    ctx.scene.background = new THREE.Color(0x0d0a08);

    const room = await loadInterior(ctx, CASTLE_HALLWAY_MODEL, SCALE, 0, /floor|ceiling|Note/);
    if (!room) return;
    this.root.add(room.model);

    this.root.add(new THREE.HemisphereLight(0xc9d6ff, 0x3a2a1c, 1.1));
    const moon = new THREE.DirectionalLight(0xb8ccff, 0.9);
    moon.position.set(10, 6, 0);
    this.root.add(moon);
    for (const z of [8, -4, -16]) this.root.add(torch(-2, 2.4, z));

    const { min, max } = room.box;
    this.exits.push(
      { position: new THREE.Vector3(-0.5, 0, max.z - 1), radius: 1.6, prompt: 'E — выйти к крепости', to: 'forest' },
      {
        position: new THREE.Vector3(-0.5, 0, min.z + 1.2),
        radius: 1.8,
        prompt: 'E — войти в тронный зал',
        to: 'throne',
        requires: 'captainDown',
        locked: 'Двери тронного зала стережёт капитан',
      },
    );

    await addDrifts(ctx, this.root, [new THREE.Vector3(1, 0, 6)]);

    if (ctx.flags.has('captainDown')) return;
    for (const at of GUARDS) ctx.mice.spawn(at.clone());
    this.captain = ctx.mice.spawn(CAPTAIN_AT.clone(), false, true);
  }

  update(_dt: number, _time: number, hero: THREE.Vector3): void {
    const captain = this.captain;
    if (!captain) return;
    if (!this.warned && hero.distanceTo(captain.position) < 12) {
      this.warned = true;
      this.ctx.say('Это капитан стражи! Сабля его едва берёт — бей морозным взмахом.');
    }
    if (!captain.alive) {
      this.captain = null;
      this.ctx.flags.add('captainDown');
      this.ctx.say('Капитан повержен! Двери тронного зала открыты.');
    }
  }

  dispose(): void {
    this.root.removeFromParent();
    disposeObject(this.root);
  }
}
