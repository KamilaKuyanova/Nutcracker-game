import { t } from '../i18n';

const SLIDE_TIME = 6200;
const FADE_TIME = 450;

export class Prologue {
  private index = 0;
  private timer = 0;
  private onDone: (() => void) | null = null;
  private lines: readonly string[] = [];

  constructor(
    private readonly root: HTMLElement,
    private readonly onSlide: (index: number) => void = () => {},
  ) {
    root.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'intro-skip') this.finish();
      else this.next();
    });
    window.addEventListener('keydown', (e) => {
      if (!this.onDone) return;
      if (e.code === 'Escape') this.finish();
      else if (e.code === 'Space' || e.code === 'Enter') this.next();
    });
  }

  start(lines: readonly string[], onDone: () => void): void {
    this.lines = lines;
    this.onDone = onDone;
    this.index = 0;
    const dots = this.root.querySelector('#intro-dots')!;
    dots.innerHTML = this.lines.map(() => '<i></i>').join('');
    this.render();
  }

  private next(): void {
    if (this.index + 1 >= this.lines.length) {
      this.finish();
      return;
    }
    const text = this.root.querySelector('#intro-text')!;
    text.classList.add('is-fading');
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.index++;
      this.render();
    }, FADE_TIME);
  }

  private render(): void {
    const text = this.root.querySelector('#intro-text')!;
    text.textContent = t(this.lines[this.index]);
    text.classList.remove('is-fading');
    this.onSlide(this.index);
    this.root.querySelectorAll('#intro-dots i').forEach((dot, i) => dot.classList.toggle('is-on', i === this.index));
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.next(), SLIDE_TIME);
  }

  private finish(): void {
    clearTimeout(this.timer);
    const done = this.onDone;
    this.onDone = null;
    done?.();
  }
}
