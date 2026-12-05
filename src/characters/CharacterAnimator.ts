import * as THREE from 'three';
import type { AnimState } from '../config/assets';

export class CharacterAnimator {
  private readonly mixer: THREE.AnimationMixer | null;
  private readonly actions = new Map<AnimState, THREE.AnimationAction>();
  private current: AnimState | null = null;
  readonly missing: AnimState[] = [];

  constructor(
    root: THREE.Object3D,
    clips: THREE.AnimationClip[],
    clipMap: Partial<Record<AnimState, string[]>>,
    label: string,
  ) {
    this.mixer = clips.length ? new THREE.AnimationMixer(root) : null;
    for (const [state, keywords] of Object.entries(clipMap) as [AnimState, string[]][]) {
      const clip = clips.find((c) => keywords.some((k) => c.name.toLowerCase().includes(k)));
      if (clip && this.mixer) {
        const action = this.mixer.clipAction(clip);
        if (state === 'jump' || state === 'attack' || state === 'special' || state === 'hit' || state === 'death') {
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
        }
        this.actions.set(state, action);
      } else {
        this.missing.push(state);
      }
    }
    if (clips.length) {
      console.info(`[Animator] ${label}: клипы в файле — ${clips.map((c) => c.name).join(', ')}`);
    }
    if (this.missing.length) {
      console.info(`[Animator] ${label}: нет анимаций — ${this.missing.join(', ')}`);
    }
  }

  get hasAnimations(): boolean {
    return this.actions.size > 0;
  }

  has(state: AnimState): boolean {
    return this.actions.has(state);
  }

  get state(): AnimState | null {
    return this.current;
  }

  play(state: AnimState, fade = 0.2, restart = false): boolean {
    const next = this.actions.get(state);
    if (!next) return false;
    if (this.current === state && !restart) return true;
    const prev = this.current ? this.actions.get(this.current) : undefined;
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (prev && prev !== next) prev.fadeOut(fade);
    this.current = state;
    return true;
  }

  duration(state: AnimState): number {
    return this.actions.get(state)?.getClip().duration ?? 0;
  }

  update(dt: number): void {
    this.mixer?.update(dt);
  }

  dispose(): void {
    this.mixer?.stopAllAction();
  }
}
