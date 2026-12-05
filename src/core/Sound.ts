import { assetUrl } from '../config/assets';
import { settings } from '../config/settings';

export type Track = 'menu' | 'home' | 'forest' | 'castle' | 'alarm' | 'victory';
export type Sfx =
  | 'swing'
  | 'snow-dig'
  | 'door'
  | 'castle-gate'
  | 'click'
  | 'key'
  | 'squeak'
  | 'steps-wood'
  | 'steps-snow'
  | 'steps-stone'
  | 'hurt'
  | 'hit'
  | 'fall';

const MUSIC: Record<Track, number> = { menu: 0.3, home: 0.28, forest: 0.22, castle: 0.25, alarm: 0.35, victory: 0.35 };
const SFX: Record<Sfx, number> = {
  swing: 0.7,
  'snow-dig': 1,
  door: 1.2,
  'castle-gate': 0.8,
  click: 0.6,
  key: 1.2,
  squeak: 1.6,
  'steps-wood': 1.4,
  'steps-snow': 0.5,
  'steps-stone': 0.8,
  hurt: 1,
  hit: 0.8,
  fall: 1.2,
};
const OGG = new Set<Sfx>(['hit', 'fall']);

const SQUEAKS = [
  [0.1, 0.7],
  [1.3, 1.1],
  [3.3, 1.1],
  [4.7, 1.6],
];

const FADE = 0.7;

interface Loop {
  source: AudioBufferSourceNode;
  gain: GainNode;
  level: number;
}

export class Sound {
  private readonly ctx = new AudioContext();
  private readonly out = this.ctx.createGain();
  private readonly buffers = new Map<Sfx, AudioBuffer>();
  private readonly loops = new Map<Sfx, Loop>();
  private readonly tracks = new Map<Track, HTMLAudioElement>();
  private track: Track | null = null;
  quiet = false;

  constructor() {
    this.out.connect(this.ctx.destination);
    const unlock = () => {
      void this.ctx.resume();
      if (this.track) void this.audio(this.track).play().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  async load(): Promise<void> {
    await Promise.all(
      (Object.keys(SFX) as Sfx[]).map(async (name) => {
        try {
          const data = await fetch(assetUrl(`assets/audio/sfx/${name}.${OGG.has(name) ? 'ogg' : 'mp3'}`)).then((r) => r.arrayBuffer());
          this.buffers.set(name, await this.ctx.decodeAudioData(data));
        } catch {
          console.warn(`[Звук] не загрузился ${name}`);
        }
      }),
    );
  }

  music(track: Track): void {
    if (track === this.track) return;
    this.track = track;
    const el = this.audio(track);
    el.volume = 0;
    void el.play().catch(() => {});
  }

  play(name: Sfx, { volume = 1, rate = 1, from = 0, length }: { volume?: number; rate?: number; from?: number; length?: number } = {}): void {
    const buffer = this.buffers.get(name);
    if (!buffer || this.ctx.state !== 'running') return;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = this.ctx.createGain();
    gain.gain.value = SFX[name] * volume;
    source.connect(gain).connect(this.out);
    source.start(0, from, length);
  }

  pluck(notes: readonly number[], step = 0.18): void {
    if (this.ctx.state !== 'running') return;
    const t0 = this.ctx.currentTime + 0.05;
    notes.forEach((n, i) => {
      if (Number.isNaN(n)) return;
      const t = t0 + i * step;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 220 * 2 ** (n / 12);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      osc.connect(gain).connect(this.out);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  squeak(volume = 1): void {
    const [from, length] = SQUEAKS[Math.floor(Math.random() * SQUEAKS.length)];
    this.play('squeak', { volume, from, length, rate: 0.9 + Math.random() * 0.25 });
  }

  loop(name: Sfx, level: number, rate = 1): void {
    let loop = this.loops.get(name);
    if (!loop) {
      if (!level) return;
      const buffer = this.buffers.get(name);
      if (!buffer) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(this.out);
      source.start();
      loop = { source, gain, level: 0 };
      this.loops.set(name, loop);
    }
    loop.source.playbackRate.value = rate;
    if (loop.level === level) return;
    loop.level = level;
    loop.gain.gain.setTargetAtTime(SFX[name] * level, this.ctx.currentTime, 0.06);
  }

  update(dt: number): void {
    this.out.gain.value = settings.sfx;
    const step = dt / FADE;
    for (const [name, el] of this.tracks) {
      const target = name === this.track ? MUSIC[name] * settings.music * (this.quiet ? 0.4 : 1) : 0;
      el.volume = target > el.volume ? Math.min(target, el.volume + step) : Math.max(target, el.volume - step);
      if (!el.volume && name !== this.track && !el.paused) el.pause();
    }
  }

  private audio(track: Track): HTMLAudioElement {
    let el = this.tracks.get(track);
    if (!el) {
      el = new Audio(assetUrl(`assets/audio/music/${track}.m4a`));
      el.loop = true;
      this.tracks.set(track, el);
    }
    return el;
  }
}
