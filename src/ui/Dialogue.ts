import { t } from '../i18n';
import { SPEAKERS, type Line, type SpeakerId } from '../story/speakers';

const CHAR_TIME = 24;
const HOLD_TIME = 2200;
const READ_PER_CHAR = 45;

export class Dialogue {
  portraits: Partial<Record<SpeakerId, string>> = {};

  private readonly name: HTMLElement;
  private readonly text: HTMLElement;
  private readonly face: HTMLImageElement;
  private line = '';
  private waiting = false;
  private shown = 0;
  private typer = 0;
  private hider = 0;

  constructor(private readonly root: HTMLElement) {
    this.name = root.querySelector('.talk__name')!;
    this.text = root.querySelector('.talk__text')!;
    this.face = root.querySelector('.talk__face img')!;
  }

  show(line: Line | null, waiting: boolean): void {
    clearInterval(this.typer);
    clearTimeout(this.hider);
    if (!line) {
      this.root.classList.remove('is-on');
      return;
    }
    const face = this.portraits[line.who];
    this.root.classList.toggle('has-face', !!face);
    if (face) this.face.src = face;
    this.name.textContent = t(SPEAKERS[line.who]);
    this.root.classList.toggle('is-waiting', waiting);
    this.root.classList.remove('is-typed');
    this.root.classList.add('is-on');

    this.line = t(line.text);
    this.waiting = waiting;
    this.shown = 0;
    this.text.textContent = '';
    this.typer = window.setInterval(() => {
      this.shown++;
      this.text.textContent = this.line.slice(0, this.shown);
      if (this.shown >= this.line.length) this.typed();
    }, CHAR_TIME);
  }

  finish(): boolean {
    if (!this.root.classList.contains('is-on') || this.shown >= this.line.length) return false;
    this.shown = this.line.length;
    this.text.textContent = this.line;
    this.typed();
    return true;
  }

  private typed(): void {
    clearInterval(this.typer);
    this.root.classList.add('is-typed');
    if (!this.waiting) this.hider = window.setTimeout(() => this.show(null, false), HOLD_TIME + this.line.length * READ_PER_CHAR);
  }
}
