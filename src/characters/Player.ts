import * as THREE from 'three';
import { dampAngle } from '../core/angles';
import { CHARACTERS, assetUrl, filesIn, hasAsset, type AnimState } from '../config/assets';
import { COMBAT, DIFFICULTY, PLAYER } from '../config/balance';
import { settings } from '../config/settings';
import { normalizeHeight, type AssetLoader } from '../core/AssetLoader';
import type { CollisionSystem } from '../systems/CollisionSystem';
import type { InputManager } from '../systems/InputManager';
import { CharacterAnimator } from './CharacterAnimator';
import { PlaceholderNutcracker } from './PlaceholderNutcracker';

const SPECIAL_TIME = 0.6;
const STRIKE_AT = 0.4;
const ROLL_PIVOT = 0.8;

export interface Strike {
  damage: number;
  range: number;
  arc: number;
  frost: boolean;
}

export class Player {
  readonly object = new THREE.Group();
  readonly velocity = new THREE.Vector3();
  grounded = true;
  jumps = 0;
  dodged = 0;
  hp: number = COMBAT.maxHp;
  canSpecial = false;
  readonly usingPlaceholder: boolean;

  private facing = 0;
  private shielded = 0;
  private calm = 0;
  private regen = 0;
  private attackTimer = 0;
  private attackTime: number = COMBAT.swingTime;
  private specialTimer = 0;
  private specialCooldown = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private readonly dodgeDir = new THREE.Vector2();
  private readonly roll = new THREE.Group();
  private combo = -1;
  private comboTimer = 0;
  private strikeTimer = 0;
  private queued: Strike | null = null;
  private strike: Strike | null = null;

  private constructor(
    private readonly animator: CharacterAnimator | null,
    private readonly placeholder: PlaceholderNutcracker | null,
    model: THREE.Object3D,
  ) {
    this.usingPlaceholder = placeholder !== null;
    this.roll.position.y = ROLL_PIVOT;
    model.position.y -= ROLL_PIVOT;
    this.roll.add(model);
    this.object.add(this.roll);
    this.object.name = 'Nutcracker';
  }

  static async create(loader: AssetLoader): Promise<Player> {
    const def = CHARACTERS.nutcracker;
    const inst = hasAsset(def.url) ? await loader.instantiate(assetUrl(def.url)) : null;
    if (inst) {
      normalizeHeight(inst.root, def.height);
      const extra = await loader.loadAnimations(filesIn(def.animationDir).map(assetUrl));
      const animator = new CharacterAnimator(inst.root, [...inst.animations, ...extra], def.clipMap, 'Щелкунчик');
      animator.play('idle', 0);
      return new Player(animator, null, inst.root);
    }
    const ph = new PlaceholderNutcracker();
    return new Player(null, ph, ph.root);
  }

  get position(): THREE.Vector3 {
    return this.object.position;
  }

  get facingAngle(): number {
    return this.facing;
  }

  get specialReady(): number {
    return 1 - this.specialCooldown / COMBAT.frostCooldown;
  }

  takeStrike(): Strike | null {
    const s = this.strike;
    this.strike = null;
    return s;
  }

  update(dt: number, input: InputManager, cameraYaw: number, collision: CollisionSystem): void {
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.specialTimer = Math.max(0, this.specialTimer - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    this.shielded = Math.max(0, this.shielded - dt);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.heal(dt);
    if (this.queued && (this.strikeTimer -= dt) <= 0) {
      this.strike = this.queued;
      this.queued = null;
    }

    if (input.attack && this.attackTimer === 0 && this.specialTimer === 0) {
      this.combo = this.comboTimer > 0 ? (this.combo + 1) % COMBAT.combo.length : 0;
      const clip = this.animator?.has('attack') ? this.animator.duration('attack') : 0;
      this.attackTime = Math.max(COMBAT.swingTime, clip);
      this.attackTimer = this.attackTime;
      this.comboTimer = this.attackTime + COMBAT.comboWindow;
      this.queue(this.attackTime, { damage: COMBAT.combo[this.combo], range: COMBAT.range, arc: COMBAT.arc, frost: false });
      this.animator?.play('attack', 0.08, true);
    }
    if (input.special && this.canSpecial && this.specialCooldown === 0 && this.attackTimer === 0) {
      this.specialTimer = SPECIAL_TIME;
      this.specialCooldown = COMBAT.frostCooldown;
      this.queue(SPECIAL_TIME, { damage: COMBAT.frostDamage, range: COMBAT.frostRange, arc: COMBAT.frostArc, frost: true });
      this.animator?.play('special', 0.08, true);
    }
    const busy = this.attackTimer > 0 || this.specialTimer > 0;

    const axis = input.moveAxis();
    const fx = -Math.sin(cameraYaw);
    const fz = -Math.cos(cameraYaw);
    const rx = Math.cos(cameraYaw);
    const rz = -Math.sin(cameraYaw);
    const dirX = fx * axis.y + rx * axis.x;
    const dirZ = fz * axis.y + rz * axis.x;
    const moving = dirX !== 0 || dirZ !== 0;
    const running = input.run && moving;
    let speed = running ? PLAYER.runSpeed : PLAYER.walkSpeed;
    if (busy && this.grounded) speed *= 0.35;

    if (input.dodge && this.dodgeCooldown === 0 && this.grounded && this.hp > 0) {
      this.dodgeDir.set(moving ? dirX : Math.sin(this.facing), moving ? dirZ : Math.cos(this.facing)).normalize();
      this.dodgeTimer = COMBAT.dodgeTime;
      this.dodgeCooldown = COMBAT.dodgeTime + COMBAT.dodgeCooldown;
      this.shielded = Math.max(this.shielded, COMBAT.dodgeTime);
      this.facing = Math.atan2(this.dodgeDir.x, this.dodgeDir.y);
      this.object.rotation.y = this.facing;
      this.dodged++;
    }
    if (this.dodgeTimer > 0) {
      this.velocity.x = this.dodgeDir.x * COMBAT.dodgeSpeed;
      this.velocity.z = this.dodgeDir.y * COMBAT.dodgeSpeed;
    } else {
      const accel = PLAYER.acceleration * (this.grounded ? 1 : PLAYER.airControl);
      const k = 1 - Math.exp(-accel * dt);
      this.velocity.x += (dirX * speed - this.velocity.x) * k;
      this.velocity.z += (dirZ * speed - this.velocity.z) * k;
    }

    if (moving && this.dodgeTimer === 0) {
      const target = Math.atan2(dirX, dirZ);
      this.facing = dampAngle(this.facing, target, PLAYER.turnSpeed, dt);
      this.object.rotation.y = this.facing;
    }

    if (input.jump && this.grounded) {
      this.velocity.y = PLAYER.jumpVelocity;
      this.grounded = false;
      this.jumps++;
      this.animator?.play('jump', 0.1, true);
    }
    this.velocity.y -= PLAYER.gravity * dt;

    const pos = this.object.position;
    pos.addScaledVector(this.velocity, dt);
    const ground = collision.resolve(pos, PLAYER.radius, PLAYER.height, PLAYER.stepUp);
    if (pos.y <= ground) {
      pos.y = ground;
      this.velocity.y = 0;
      this.grounded = true;
    } else {
      this.grounded = pos.y - ground < 0.02 && this.velocity.y <= 0;
    }

    this.roll.rotation.x = this.dodgeTimer > 0 ? (1 - this.dodgeTimer / COMBAT.dodgeTime) * Math.PI * 2 : 0;
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this.animator) {
      this.animator.update(dt);
      if (!busy) this.animator.play(this.pickState(horizSpeed));
    } else if (this.placeholder) {
      const speed01 = Math.min(horizSpeed / PLAYER.runSpeed, 1) * (horizSpeed > 0.2 ? 1 : 0);
      const attack01 = this.attackTimer > 0 ? 1 - this.attackTimer / this.attackTime : 0;
      const spin01 = this.specialTimer > 0 ? 1 - this.specialTimer / SPECIAL_TIME : 0;
      this.placeholder.animate(dt, speed01, this.grounded, attack01, spin01);
    }
  }

  private queue(duration: number, strike: Strike): void {
    this.queued = strike;
    this.strikeTimer = duration * STRIKE_AT;
  }

  private pickState(horizSpeed: number): AnimState {
    const a = this.animator!;
    if (!this.grounded && a.has('jump')) return 'jump';
    if (horizSpeed > PLAYER.walkSpeed + 0.5 && a.has('run')) return 'run';
    if (horizSpeed > 0.3 && a.has('walk')) return 'walk';
    if (horizSpeed > 0.3 && a.has('run')) return 'run';
    return 'idle';
  }

  private heal(dt: number): void {
    this.calm += dt;
    if (this.hp <= 0 || this.hp >= COMBAT.maxHp || this.calm < COMBAT.regenDelay) return;
    this.regen += COMBAT.regenRate * dt;
    const whole = Math.floor(this.regen);
    this.regen -= whole;
    this.hp = Math.min(COMBAT.maxHp, this.hp + whole);
  }

  hurt(damage: number, from: THREE.Vector3): boolean {
    if (this.hp <= 0 || this.shielded > 0) return false;
    this.hp = Math.max(0, Math.round(this.hp - damage * DIFFICULTY[settings.difficulty].hurt));
    this.shielded = 0.6;
    this.calm = 0;
    const dx = this.position.x - from.x;
    const dz = this.position.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    this.velocity.set((dx / len) * 6, 3, (dz / len) * 6);
    this.grounded = false;
    this.animator?.play('hit', 0.05, true);
    return true;
  }

  rest(dt: number, faceTo?: number): void {
    this.velocity.set(0, 0, 0);
    if (faceTo !== undefined) {
      this.facing = dampAngle(this.facing, faceTo, PLAYER.turnSpeed, dt);
      this.object.rotation.y = this.facing;
    }
    this.animator?.update(dt);
    this.animator?.play('idle');
    this.placeholder?.animate(dt, 0, true, 0, 0);
  }

  teleport(p: THREE.Vector3, yaw: number): void {
    this.object.position.copy(p);
    this.velocity.set(0, 0, 0);
    this.facing = yaw + Math.PI;
    this.object.rotation.y = this.facing;
  }
}
