import * as THREE from 'three';
import { Player } from '../characters/Player';
import { Combat } from '../combat/Combat';
import { unconvertedModels } from '../config/assets';
import { COMBAT, PLAYER } from '../config/balance';
import { Slashes } from '../effects/Slash';
import { SnowParticles } from '../effects/SnowParticles';
import { Mice } from '../enemies/Mice';
import type { Level, LevelExit, LevelId, Talker, Usable } from '../levels/Level';
import { CastleHallway } from '../levels/CastleHallway';
import { MarieRoom } from '../levels/MarieRoom';
import { ThroneRoom } from '../levels/ThroneRoom';
import { Story, type Lesson, type StoryState } from '../story/Story';
import { ENDING, LINES, PROLOGUE, STEPS } from '../story/script';
import type { Line, SpeakerId } from '../story/speakers';
import { Snow } from '../snow/Snow';
import { WinterForest } from '../levels/WinterForest';
import { CameraController } from '../systems/CameraController';
import { CollisionSystem } from '../systems/CollisionSystem';
import { InputManager } from '../systems/InputManager';
import { AssetLoader } from './AssetLoader';
import { GameLoop } from './GameLoop';
import { SceneManager } from './SceneManager';
import { Sound, type Sfx, type Track } from './Sound';
import { score, type Result } from './score';

export type GameState = 'loading' | 'menu' | 'intro' | 'playing' | 'paused' | 'defeat' | 'victory';

export interface GameEvents {
  onStateChange?: (state: GameState) => void;
  onFps?: (fps: number) => void;
  onPrompt?: (text: string | null) => void;
  onGoal?: (text: string | null, hint?: string) => void;
  onLesson?: (lines: Lesson | null) => void;
  onSay?: (line: Line | null, waiting: boolean) => void;
  finishLine?: () => boolean;
  onStats?: (hp: number, maxHp: number, snow: number) => void;
  onBoss?: (health: number | null) => void;
  onVictory?: (result: Result) => void;
}

const LEVELS: Record<LevelId, () => Level> = {
  room: () => new MarieRoom(),
  forest: () => new WinterForest(),
  castle: () => new CastleHallway(),
  throne: () => new ThroneRoom(),
};

const MUSIC: Record<LevelId, Track> = { room: 'home', forest: 'forest', castle: 'castle', throne: 'castle' };
const FOOTSTEPS: Record<LevelId, Sfx> = { room: 'steps-wood', forest: 'steps-snow', castle: 'steps-stone', throne: 'steps-stone' };
const STEP_SOUNDS = [...new Set(Object.values(FOOTSTEPS))];

function startLevel(): LevelId {
  const q = new URLSearchParams(location.search).get('level');
  return q && q in LEVELS ? (q as LevelId) : 'room';
}

export class Game {
  readonly sceneManager: SceneManager;
  readonly input: InputManager;
  readonly loader = new AssetLoader();
  readonly collision = new CollisionSystem();
  readonly cameraController: CameraController;
  private readonly loop: GameLoop;
  private readonly snowfall: SnowParticles;
  readonly combat = new Combat(this.collision);
  readonly snow: Snow;
  readonly sound = new Sound();
  readonly mice: Mice;
  private readonly slashes: Slashes;
  private level!: Level;
  levelId: LevelId = startLevel();
  player!: Player;
  state: GameState = 'loading';
  private fpsTimer = 0;
  private nearExit: LevelExit | null = null;
  private nearTalker: Talker | null = null;
  private nearUsable: Usable | null = null;
  private promptText: string | null = null;
  private talk: Line[] = [];
  private talkWith: Talker | null = null;
  private talkWho: SpeakerId = 'marie';
  private introShot = 0;
  private introTime = 0;
  cutscene: readonly string[] = PROLOGUE;
  private sceneMusic: Track = 'alarm';
  private sceneDone: (() => void) | null = null;
  private switching = false;
  private readonly story: Story;
  private readonly flags = new Set<string>();
  private introSeen = false;
  private walked = 0;
  private readonly lastPos = new THREE.Vector3();
  private stats = '';
  private meltSeen = false;
  private boss: number | null = null;
  private playTime = 0;
  private ending = 0;
  private lastHp: number = COMBAT.maxHp;

  constructor(canvas: HTMLCanvasElement, private readonly events: GameEvents = {}) {
    this.sceneManager = new SceneManager(canvas);
    this.input = new InputManager(canvas);
    this.cameraController = new CameraController(this.sceneManager.camera, this.collision);
    const scene = this.sceneManager.scene;
    this.snowfall = new SnowParticles(this.sceneManager.quality === 'high' ? 3500 : 1500);
    scene.add(this.snowfall.points);
    this.snow = new Snow(scene, this.collision);
    this.snow.onWall = (spot) => spot && this.flags.add(`wall:${spot}`);
    this.snow.onMelt = () => {
      if (this.meltSeen) return;
      this.meltSeen = true;
      this.events.onSay?.({ who: 'marie', text: LINES.melt }, false);
    };
    this.mice = new Mice(scene, this.collision, this.combat, this.sound);
    this.slashes = new Slashes(scene);
    this.loop = new GameLoop(this.tick);
    this.story = new Story(STEPS, {
      goal: (text, hint) => this.events.onGoal?.(text, hint),
      lesson: (lines) => this.events.onLesson?.(lines),
      say: (line) => this.talk.length === 0 && this.events.onSay?.(line, false),
      talk: (lines) => this.startTalk(lines, null),
    });

    document.addEventListener('pointerlockchange', () => {
      if (this.state === 'playing' && !this.input.locked) this.setState('paused');
    });
  }

  async init(): Promise<void> {
    const unconverted = unconvertedModels();
    if (unconverted.length) {
      console.warn(`[Ассеты] Эти файлы браузер не загрузит — нужна конвертация в GLB:\n  ${unconverted.join('\n  ')}`);
    }
    this.sound.music('menu');
    const sounds = this.sound.load();
    this.player = await Player.create(this.loader);
    this.sceneManager.scene.add(this.player.object);
    await this.buildLevel(this.levelId);
    await sounds;
    this.cameraController.yaw = this.level.menuYaw ?? this.level.spawnYaw + Math.PI * 0.82;
    this.setState('menu');
    this.loop.start();
  }

  private async buildLevel(id: LevelId, from?: LevelId): Promise<void> {
    const level = LEVELS[id]();
    await level.build({
      scene: this.sceneManager.scene,
      collision: this.collision,
      loader: this.loader,
      quality: this.sceneManager.quality,
      flags: this.flags,
      combat: this.combat,
      snow: this.snow,
      sound: this.sound,
      mice: this.mice,
      player: this.player,
      say: (text) => this.talk.length === 0 && this.events.onSay?.({ who: 'marie', text }, false),
      talk: (lines) => this.startTalk(lines, null),
      cutscene: (lines, music, then) =>
        this.playScene(lines, music, () => {
          this.resume();
          then?.();
        }),
    });
    this.level = level;
    this.levelId = id;
    const at = (from && this.level.arrivals?.[from]) || { position: this.level.spawn, yaw: this.level.spawnYaw };
    this.player.teleport(at.position, at.yaw);
    this.lastPos.copy(at.position);
    this.cameraController.yaw = at.yaw;
    this.cameraController.pitch = 0.32;
    this.sceneManager.renderer.compile(this.sceneManager.scene, this.sceneManager.camera);
  }

  async goTo(id: LevelId, resume = this.state === 'playing'): Promise<void> {
    if (this.switching) return;
    this.switching = true;
    if (id !== this.levelId) this.sound.play(id === 'room' || this.levelId === 'room' ? 'door' : 'castle-gate');
    this.setState('loading');
    this.showPrompt(null);
    this.talk = [];
    this.talkWith = null;
    this.events.onSay?.(null, false);
    this.level.dispose();
    this.snow.clear();
    this.combat.clear();
    this.mice.clear();
    this.slashes.clear();
    this.collision.clear();
    await this.buildLevel(id, this.levelId);
    this.switching = false;
    this.setState(resume ? 'playing' : 'menu');
  }

  private showPrompt(text: string | null): void {
    if (text === this.promptText) return;
    this.promptText = text;
    this.events.onPrompt?.(text);
  }

  private updatePrompt(): void {
    const p = this.player.position;
    const exit = this.findExit();
    this.nearExit = exit;
    this.nearTalker = exit ? null : (this.level.talkers?.find((t) => flat(p, t.position) < t.radius) ?? null);
    this.nearUsable = exit || this.nearTalker ? null : (this.level.usables?.find((u) => u.prompt && flat(p, u.position) < u.radius) ?? null);
    let text: string | null = null;
    if (exit) text = this.isOpen(exit) ? exit.prompt : (exit.locked ?? null);
    else if (this.nearTalker) text = this.nearTalker.prompt;
    else if (this.nearUsable) text = this.nearUsable.prompt;
    else if (this.snow.driftAt(p) && !this.snow.full) text = 'Зажми F — набрать снег';
    this.showPrompt(text);
  }

  private isOpen(exit: LevelExit): boolean {
    return !exit.requires || this.flags.has(exit.requires);
  }

  private findExit(): LevelExit | null {
    const p = this.player.position;
    return this.level.exits.find((e) => flat(p, e.position) < e.radius) ?? null;
  }

  private startTalk(lines: Line[], talker: Talker | null): void {
    if (!lines.length) return;
    this.talk = [...lines];
    this.talkWith = talker;
    this.talkWho = talker?.who ?? lines[0].who;
    this.showPrompt(null);
    this.events.onSay?.(this.talk[0], true);
  }

  private nextLine(): void {
    if (this.events.finishLine?.()) return;
    this.talk.shift();
    if (this.talk.length) {
      this.events.onSay?.(this.talk[0], true);
      return;
    }
    this.events.onSay?.(null, false);
    this.flags.add(`talked:${this.talkWho}`);
    this.talkWith = null;
  }

  retry(): void {
    this.player.hp = this.lastHp = COMBAT.maxHp;
    this.input.requestLock();
    void this.goTo(this.levelId, true);
  }

  setShot(shot: number): void {
    this.introShot = shot;
    this.introTime = 0;
  }

  private playScene(lines: readonly string[], music: Track, done: () => void): void {
    this.cutscene = lines;
    this.sceneMusic = music;
    this.sceneDone = done;
    this.setShot(0);
    this.talk = [];
    this.events.onSay?.(null, false);
    this.showPrompt(null);
    this.input.exitLock();
    this.setState('intro');
  }

  private resume(): void {
    this.input.endFrame();
    this.setState('playing');
    this.input.requestLock();
  }

  pause(): void {
    if (this.state === 'playing') this.setState('paused');
  }

  toMenu(): void {
    this.setState('menu');
  }

  play(): void {
    if (this.state === 'intro' && this.sceneDone) {
      const done = this.sceneDone;
      this.sceneDone = null;
      done();
      return;
    }
    if (this.state === 'menu' && !this.introSeen) {
      this.introSeen = true;
      this.player.teleport(this.level.spawn, this.level.spawnYaw);
      this.setState('intro');
      return;
    }
    if (this.state === 'menu') this.player.teleport(this.level.spawn, this.level.spawnYaw);
    if (this.state === 'menu' || this.state === 'intro') {
      this.cameraController.yaw = this.level.spawnYaw;
      this.cameraController.pitch = 0.32;
      this.input.endFrame();
      this.flags.add('starStolen');
    }
    this.setState('playing');
    this.input.requestLock();
  }

  private setState(s: GameState): void {
    this.state = s;
    this.input.enabled = s === 'playing';
    this.snowfall.points.visible = s === 'menu' || (this.level?.snow ?? false);
    const shot = s === 'menu' ? this.level?.menuShot : undefined;
    if (shot) this.player.teleport(shot.hero, Math.atan2(shot.camera.x - shot.hero.x, shot.camera.z - shot.hero.z));
    this.sound.music(s === 'intro' ? this.sceneMusic : s === 'victory' ? 'victory' : s === 'menu' || s === 'loading' ? 'menu' : MUSIC[this.levelId]);
    this.sound.quiet = s === 'paused' || s === 'defeat';
    if (s !== 'playing' && s !== 'paused') this.events.onBoss?.((this.boss = null));
    this.events.onStateChange?.(s);
  }

  private readonly tick = (dt: number, time: number): void => {
    const target = this.player.position;
    if (this.state === 'loading') {
      this.updateSound(dt);
      return;
    }
    if (this.state === 'playing') {
      const talking = this.talk.length > 0;
      if (talking) this.listen(dt);
      else this.act(dt);
      this.mice.update(dt, this.player);
      this.cameraController.update(dt, this.input, target);
      this.trackWalk();
      this.story.update(this.storyState());
      this.sendStats();
      this.playTime += dt;
      if (this.flags.has('starBack') && (this.ending += dt) > 1.5) {
        this.playScene(ENDING, 'victory', () => this.finish());
        return;
      }
      if (this.player.hp < this.lastHp) this.sound.play(this.player.hp > 0 ? 'hurt' : 'fall', { rate: 0.9 + Math.random() * 0.2 });
      this.lastHp = this.player.hp;
      if (this.player.hp <= 0) {
        this.setState('defeat');
        this.input.exitLock();
        return;
      }
      if (!talking && this.input.interact) {
        if (this.nearExit && this.isOpen(this.nearExit)) {
          void this.goTo(this.nearExit.to);
          this.input.endFrame();
          return;
        }
        if (this.nearTalker) this.startTalk(this.story.talk(this.nearTalker.who), this.nearTalker);
        else this.nearUsable?.use();
      }
    } else if (this.state === 'intro' && this.level.cinematic) {
      this.introTime += dt;
      this.level.cinematic(this.introShot, this.introTime, this.sceneManager.camera);
      this.player.rest(dt);
    } else if (this.state === 'menu' && this.level.menuShot) {
      const { camera, look } = this.level.menuShot;
      const cam = this.sceneManager.camera;
      cam.position.set(camera.x + Math.sin(time * 0.3) * 0.25, camera.y + Math.sin(time * 0.5) * 0.05, camera.z);
      cam.lookAt(look);
    } else if (this.state === 'menu' || this.state === 'intro') {
      this.cameraController.orbit(dt, target);
    }
    this.level.update(dt, time, target);
    this.slashes.update(dt);
    this.updateSound(dt);
    this.snowfall.update(time, this.sceneManager.camera.position);
    this.sceneManager.render();
    this.input.endFrame();

    this.fpsTimer += dt;
    if (this.fpsTimer > 0.5) {
      this.fpsTimer = 0;
      this.events.onFps?.(this.loop.fps);
    }
  };

  private act(dt: number): void {
    const p = this.player.position;
    this.player.canSpecial = this.snow.amount >= COMBAT.frostCost;
    this.player.update(dt, this.input, this.cameraController.yaw, this.collision);
    this.fight();
    if (this.input.build) this.snow.build(p, this.player.facingAngle);
    this.snow.update(dt, p, this.input.dig);
    this.updatePrompt();
  }

  private listen(dt: number): void {
    const p = this.player.position;
    const t = this.talkWith?.position;
    this.player.rest(dt, t ? Math.atan2(t.x - p.x, t.z - p.z) : undefined);
    this.snow.update(dt, p, false);
    if (this.input.interact || this.input.jump || this.input.attack) this.nextLine();
  }

  private fight(): void {
    const strike = this.player.takeStrike();
    if (!strike) return;
    const p = this.player.position;
    const facing = this.player.facingAngle;
    if (strike.frost) {
      this.snow.amount -= COMBAT.frostCost;
      this.snow.spray(p, facing, strike.range, THREE.MathUtils.degToRad(strike.arc));
    }
    this.sound.play('swing', { rate: strike.frost ? 0.7 : 0.9 + Math.random() * 0.2 });
    const freeze = strike.frost ? COMBAT.frostFreeze : 0;
    const hits = this.combat.swing({ origin: p, facing, range: strike.range, arc: strike.arc, damage: strike.damage, freeze });
    if (hits || (!strike.frost && this.snow.chop(p, facing, strike.range, strike.arc))) this.sound.play('hit');
    this.slashes.spawn(p, facing, strike.range, strike.arc, strike.frost);
  }

  private updateSound(dt: number): void {
    const active = this.state === 'playing' && this.talk.length === 0;
    const v = this.player.velocity;
    const speed = Math.hypot(v.x, v.z);
    const walking = active && this.player.grounded && speed > 0.6;
    const rate = Math.min(1.3, Math.max(0.9, speed / PLAYER.walkSpeed));
    for (const steps of STEP_SOUNDS) this.sound.loop(steps, walking && steps === FOOTSTEPS[this.levelId] ? 1 : 0, rate);
    this.sound.loop('snow-dig', active && this.snow.digging ? 1 : 0);
    this.sound.update(dt);
  }

  private finish(): void {
    this.setState('victory');
    this.input.exitLock();
    this.events.onVictory?.(
      score({
        time: this.playTime,
        kills: this.mice.kills,
        keys: [...this.flags].filter((f) => f.startsWith('key:')).length,
        captain: this.flags.has('captainDown'),
        secrets: [...this.flags].filter((f) => f.startsWith('secret:')).length,
      }),
    );
  }

  private sendStats(): void {
    const boss = this.level.bossHealth?.() ?? null;
    const rounded = boss === null ? null : Math.ceil(boss * 100) / 100;
    if (rounded !== this.boss) {
      this.boss = rounded;
      this.events.onBoss?.(rounded);
    }
    const hp = this.player.hp;
    const snow = Math.floor(this.snow.amount);
    const key = `${hp}/${snow}`;
    if (key === this.stats) return;
    this.stats = key;
    this.events.onStats?.(hp, COMBAT.maxHp, snow);
  }

  private trackWalk(): void {
    const p = this.player.position;
    const step = Math.hypot(p.x - this.lastPos.x, p.z - this.lastPos.z);
    if (step < 2) this.walked += step;
    this.lastPos.copy(p);
  }

  private storyState(): StoryState {
    const p = this.player.position;
    const points = this.level.points ?? {};
    return {
      level: this.levelId,
      walked: this.walked,
      jumps: this.player.jumps,
      snow: this.snow.amount,
      keys: [...this.flags].filter((f) => f.startsWith('key:')).length,
      flag: (name) => this.flags.has(name),
      near: (name, r) => {
        const pt = points[name];
        return !!pt && Math.hypot(p.x - pt.x, p.z - pt.z) < r;
      },
    };
  }

  debugInfo(): Record<string, unknown> {
    const p = this.player.position;
    const info = this.sceneManager.renderer.info;
    return {
      level: this.levelId,
      state: this.state,
      player: [p.x, p.y, p.z].map((v) => +v.toFixed(2)),
      grounded: this.player.grounded,
      placeholder: this.player.usingPlaceholder,
      camera: this.sceneManager.camera.position.toArray().map((v) => +v.toFixed(2)),
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      colliders: this.collision.count,
      fps: this.loop.fps,
    };
  }
}

function flat(a: THREE.Vector3, b: THREE.Vector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
