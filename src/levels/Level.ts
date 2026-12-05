import type * as THREE from 'three';
import type { Player } from '../characters/Player';
import type { Combat } from '../combat/Combat';
import type { AssetLoader } from '../core/AssetLoader';
import type { Sound, Track } from '../core/Sound';
import type { Mice } from '../enemies/Mice';
import type { Snow } from '../snow/Snow';
import type { Line, SpeakerId } from '../story/speakers';
import type { CollisionSystem } from '../systems/CollisionSystem';

export interface LevelContext {
  scene: THREE.Scene;
  collision: CollisionSystem;
  loader: AssetLoader;
  quality: 'low' | 'high';
  flags: Set<string>;
  combat: Combat;
  snow: Snow;
  sound: Sound;
  mice: Mice;
  player: Player;
  say(text: string): void;
  talk(lines: Line[]): void;
  cutscene(lines: readonly string[], music: Track, then?: () => void): void;
}

export type LevelId = 'room' | 'forest' | 'castle' | 'throne';

export interface LevelArrival {
  position: THREE.Vector3;
  yaw: number;
}

export interface LevelExit {
  position: THREE.Vector3;
  radius: number;
  prompt: string;
  to: LevelId;
  requires?: string;
  locked?: string;
}

export interface Talker {
  who: SpeakerId;
  position: THREE.Vector3;
  radius: number;
  prompt: string;
}

export interface Usable {
  position: THREE.Vector3;
  radius: number;
  prompt: string;
  use(): void;
}

export interface Level {
  readonly name: string;
  readonly spawn: THREE.Vector3;
  readonly spawnYaw: number;
  readonly points?: Readonly<Record<string, THREE.Vector3>>;
  readonly menuYaw?: number;
  readonly menuShot?: { hero: THREE.Vector3; camera: THREE.Vector3; look: THREE.Vector3 };
  readonly arrivals?: Partial<Record<LevelId, LevelArrival>>;
  readonly snow: boolean;
  readonly exits: readonly LevelExit[];
  readonly talkers?: readonly Talker[];
  readonly usables?: readonly Usable[];
  readonly shots?: number;
  cinematic?(shot: number, t: number, camera: THREE.PerspectiveCamera): void;
  bossHealth?(): number | null;
  build(ctx: LevelContext): Promise<void>;
  update(dt: number, time: number, playerPos: THREE.Vector3): void;
  dispose(): void;
}
