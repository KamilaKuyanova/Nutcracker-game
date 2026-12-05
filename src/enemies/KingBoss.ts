import * as THREE from 'three';
import { MouseKing } from '../characters/MouseKing';
import { angleDiff, type Hittable } from '../combat/Combat';
import { KING } from '../config/balance';
import { dampAngle } from '../core/angles';
import type { LevelContext } from '../levels/Level';

type State = 'wait' | 'walk' | 'swing' | 'cast' | 'stagger' | 'fall' | 'dead';
type Spell = 'summon' | 'fire' | 'ring';

interface Fireball {
  mesh: THREE.Mesh;
  dir: THREE.Vector3;
  life: number;
}

const BODY = 0.6;
const HEIGHT = 2.2;
const STEP_UP = 0.5;
const GRAVITY = 18;
const SWING_HIT = 0.4;
const CAST_RELEASE = 0.5;
const ORANGE = 0xff6a1a;

const ballGeo = new THREE.SphereGeometry(0.22, 12, 10);
const haloGeo = new THREE.SphereGeometry(0.42, 12, 10);
const ringGeo = new THREE.CylinderGeometry(1, 1, 0.7, 72, 1, true).translate(0, 0.35, 0);
const tmp = new THREE.Vector3();
const eye = new THREE.Vector3();

export class KingBoss implements Hittable {
  readonly king = new MouseKing();
  readonly radius = KING.radius;
  hp: number = KING.hp;
  onPhase: ((phase: number) => void) | null = null;
  onDown: (() => void) | null = null;

  private state: State = 'wait';
  private time = 0;
  private facing = 0;
  private fallSpeed = 0;
  private castTimer: number = KING.castEvery;
  private summonTimer = 4;
  private spell: Spell = 'fire';
  private released = false;
  private struck = false;
  private taken = 0;
  private phase = 1;
  private flash = 0;
  private frozen = 0;
  private lastFire = false;
  private readonly materials: THREE.MeshStandardMaterial[] = [];
  private readonly fireballs: Fireball[] = [];
  private readonly ring: THREE.Mesh;
  private ringRadius = -1;
  private ringHit = false;
  private readonly fx = new THREE.Group();
  private readonly ballMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  private readonly haloMat = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
  private readonly glow = new THREE.PointLight(ORANGE, 0, 9, 1.6);

  constructor(
    private readonly ctx: LevelContext,
    at: THREE.Vector3,
  ) {
    this.king.root.position.copy(at);
    this.king.root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m?.isMeshStandardMaterial && m.emissive.getHex() === 0 && !this.materials.includes(m)) this.materials.push(m);
    });
    this.ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.75, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.ring.visible = false;
    this.fx.add(this.ring, this.glow);
  }

  get root(): THREE.Object3D {
    return this.king.root;
  }

  get effects(): THREE.Object3D {
    return this.fx;
  }

  get position(): THREE.Vector3 {
    return this.king.root.position;
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  get health(): number {
    return this.hp / KING.hp;
  }

  get started(): boolean {
    return this.state !== 'wait';
  }

  start(): void {
    if (this.state !== 'wait') return;
    this.state = 'walk';
    this.ctx.combat.add(this);
  }

  hit(damage: number, from: THREE.Vector3, freeze = 0): void {
    if (!this.alive || this.state === 'wait') return;
    this.hp = Math.max(0, this.hp - damage);
    this.flash = 1;
    this.ctx.sound.squeak(0.6);
    if (!this.alive) {
      this.ctx.combat.remove(this);
      this.state = 'fall';
      this.time = 0;
      this.ring.visible = false;
      return;
    }
    const phase = this.health > 2 / 3 ? 1 : this.health > 1 / 3 ? 2 : 3;
    if (phase !== this.phase) {
      this.phase = phase;
      this.castTimer = 1.5;
      this.onPhase?.(phase);
    }
    if (freeze > 0) this.frozen = Math.min(freeze, 1.6);
    this.taken += damage;
    if (this.state === 'cast' && freeze === 0) return;
    if (this.frozen > 0 || this.taken >= KING.poise) {
      this.taken = 0;
      this.state = 'stagger';
      this.time = 0;
      tmp.set(this.position.x - from.x, 0, this.position.z - from.z).setLength(0.5);
      this.position.add(tmp);
    }
  }

  update(dt: number): void {
    this.time += dt;
    this.frozen = Math.max(0, this.frozen - dt);
    this.updateFx(dt);
    if (this.state === 'dead') return;
    if (this.state === 'fall') return this.fall(dt);

    const hero = this.ctx.player.position;
    const p = this.position;
    const dist = Math.hypot(hero.x - p.x, hero.z - p.z);
    const toHero = Math.atan2(hero.x - p.x, hero.z - p.z);
    let speed = 0;
    let attack = 0;
    let cast = 0;

    if (this.state !== 'wait' && this.ctx.player.hp > 0) {
      this.castTimer -= dt;
      this.summonTimer -= dt;
    }

    switch (this.state) {
      case 'wait':
        break;
      case 'walk':
        if (this.ctx.player.hp <= 0) break;
        this.facing = dampAngle(this.facing, toHero, 5, dt);
        if (this.summonTimer <= 0 && this.ctx.mice.alive < 2) this.cast('summon');
        else if (this.castTimer <= 0 && this.phase > 1) this.cast(this.phase === 3 && !this.lastFire ? 'ring' : 'fire');
        else if (dist < KING.reach) {
          this.state = 'swing';
          this.time = 0;
          this.struck = false;
        } else if (dist > KING.reach * 0.8) {
          speed = KING.speed * (this.phase === 3 ? 1.25 : 1);
          p.x += Math.sin(this.facing) * speed * dt;
          p.z += Math.cos(this.facing) * speed * dt;
        }
        break;
      case 'swing': {
        const k = this.time / KING.swingTime;
        attack = Math.min(k, 1);
        if (k < SWING_HIT) this.facing = dampAngle(this.facing, toHero, 4, dt);
        if (!this.struck && k >= SWING_HIT) {
          this.struck = true;
          this.ctx.sound.play('swing', { rate: 0.6 });
          if (dist < KING.reach + 0.4 && Math.abs(angleDiff(toHero, this.facing)) < 1.2) this.ctx.player.hurt(KING.swingDamage, p);
        }
        if (k >= 1) this.state = 'walk';
        break;
      }
      case 'cast': {
        const k = this.time / KING.castTime;
        cast = Math.min(k, 1);
        this.facing = dampAngle(this.facing, toHero, 3, dt);
        if (!this.released && k >= CAST_RELEASE) {
          this.released = true;
          this.release();
        }
        if (k >= 1) this.state = 'walk';
        break;
      }
      case 'stagger':
        if (this.time > (this.frozen > 0 ? this.frozen + 0.2 : 0.6)) this.state = 'walk';
        break;
    }

    this.settle(dt);
    this.king.root.rotation.y = this.facing;
    this.king.root.rotation.z = this.state === 'stagger' ? Math.sin(this.time * 30) * 0.03 : 0;
    this.king.animate(this.frozen > 0 ? 0 : dt, speed / KING.speed, attack, cast);
    this.tint(dt);
  }

  private cast(spell: Spell): void {
    this.spell = spell;
    this.state = 'cast';
    this.time = 0;
    this.released = false;
    if (spell === 'summon') this.summonTimer = KING.summonEvery;
    else {
      this.castTimer = KING.castEvery - (this.phase === 3 ? 1.5 : 0);
      this.lastFire = spell === 'fire';
    }
  }

  private release(): void {
    const p = this.position;
    if (this.spell === 'summon') {
      for (const side of [-1, 1]) {
        tmp.set(p.x + Math.cos(this.facing) * side * 2.2, 0, p.z - Math.sin(this.facing) * side * 2.2);
        this.ctx.mice.spawn(tmp.clone(), true);
      }
      this.ctx.sound.squeak(1);
      return;
    }
    if (this.spell === 'ring') {
      this.ringRadius = 0.5;
      this.ringHit = false;
      this.ring.position.set(p.x, p.y, p.z);
      this.ring.visible = true;
      return;
    }
    const hero = this.ctx.player.position;
    const from = new THREE.Vector3(p.x + Math.sin(this.facing) * 0.5, p.y + 2, p.z + Math.cos(this.facing) * 0.5);
    const aim = new THREE.Vector3(hero.x, hero.y + 0.9, hero.z).sub(from).normalize();
    const count = this.phase === 3 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const turn = (i - (count - 1) / 2) * KING.fireball.spread;
      const mesh = new THREE.Mesh(ballGeo, this.ballMat);
      mesh.add(new THREE.Mesh(haloGeo, this.haloMat));
      mesh.position.copy(from);
      this.fx.add(mesh);
      this.fireballs.push({ mesh, dir: aim.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, turn), life: 3 });
    }
  }

  private updateFx(dt: number): void {
    const hero = this.ctx.player.position;
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const f = this.fireballs[i];
      const pos = f.mesh.position;
      tmp.copy(pos).addScaledVector(f.dir, KING.fireball.speed * dt);
      f.life -= dt;
      eye.set(hero.x, hero.y + 0.9, hero.z);
      let gone = f.life <= 0 || tmp.y < 0.1;
      if (!gone && (this.ctx.snow.burn(pos, tmp) || !this.ctx.collision.lineOfSight(pos, tmp))) gone = true;
      else if (!gone && tmp.distanceTo(eye) < 0.7) {
        this.ctx.player.hurt(KING.fireball.damage, pos);
        gone = true;
      }
      if (gone) {
        f.mesh.removeFromParent();
        this.fireballs.splice(i, 1);
      } else pos.copy(tmp);
    }

    if (this.ringRadius > 0) {
      const before = this.ringRadius;
      this.ringRadius += KING.ring.speed * dt;
      this.ring.scale.set(this.ringRadius, 1, this.ringRadius);
      (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.75 * Math.min(1, (KING.ring.reach - this.ringRadius) / 3);
      const c = this.ring.position;
      const d = Math.hypot(hero.x - c.x, hero.z - c.z);
      if (!this.ringHit && d > before - 0.3 && d <= this.ringRadius + 0.3) {
        this.ringHit = true;
        eye.set(c.x, c.y + 0.4, c.z);
        tmp.set(hero.x, hero.y + 0.4, hero.z);
        const jumped = hero.y - c.y > 0.45;
        if (!jumped && !this.ctx.snow.shelters(eye, tmp) && this.ctx.collision.lineOfSight(eye, tmp)) this.ctx.player.hurt(KING.ring.damage, c);
      }
      if (this.ringRadius > KING.ring.reach) {
        this.ringRadius = -1;
        this.ring.visible = false;
      }
    }

    const burning = this.fireballs.length > 0 || this.ringRadius > 0 || (this.state === 'cast' && this.spell !== 'summon');
    this.glow.intensity = THREE.MathUtils.damp(this.glow.intensity, burning ? 14 : 0, 6, dt);
    this.glow.position.copy(this.fireballs[0]?.mesh.position ?? this.position).y += 1.5;
  }

  private settle(dt: number): void {
    const p = this.position;
    const ground = this.ctx.collision.resolve(p, BODY, HEIGHT, STEP_UP);
    if (p.y > ground + 0.01) {
      this.fallSpeed += GRAVITY * dt;
      p.y = Math.max(ground, p.y - this.fallSpeed * dt);
    } else {
      this.fallSpeed = 0;
      p.y = ground;
    }
  }

  private fall(dt: number): void {
    const k = Math.min(1, this.time / 0.9);
    this.king.root.rotation.x = -(Math.PI / 2) * k * k;
    this.king.root.position.y = Math.max(0, this.king.root.position.y - dt * 0.3);
    this.tint(dt);
    if (k < 1) return;
    this.state = 'dead';
    this.onDown?.();
  }

  private tint(dt: number): void {
    this.flash = Math.max(0, this.flash - dt * 5);
    const ice = this.frozen > 0 ? 0.35 : 0;
    for (const m of this.materials) m.emissive.setRGB(this.flash * 0.8, ice * 0.6, ice);
  }
}
