import type { InputManager } from '../systems/InputManager';

const BUTTONS: [string, string, string][] = [
  ['»', 'KeyC', 'dodge'],
  ['❄', 'Mouse2', 'frost'],
  ['⚔', 'Mouse0', 'attack'],
  ['✋', 'KeyF', 'dig'],
  ['▦', 'KeyQ', 'wall'],
  ['▲', 'Space', 'jump'],
  ['E', 'KeyE', 'use'],
];
const STICK_R = 56;
const LOOK_SPEED = 2.2;

export const isTouch = (): boolean => matchMedia('(pointer: coarse)').matches;

export function touchControls(root: HTMLElement, input: InputManager, onPause: () => void): void {
  const ui = document.createElement('div');
  ui.className = 'touch';
  ui.innerHTML = `
    <div class="touch__zone touch__zone--move"><div class="touch__stick"><i></i></div></div>
    <div class="touch__zone touch__zone--look"></div>
    <div class="touch__btns">${BUTTONS.map(([label, , name]) => `<button type="button" class="touch__btn touch__btn--${name}">${label}</button>`).join('')}</div>
    <button type="button" class="touch__pause">II</button>`;
  root.append(ui);

  const stick = ui.querySelector<HTMLElement>('.touch__stick')!;
  const knob = stick.querySelector('i')!;
  const move = ui.querySelector<HTMLElement>('.touch__zone--move')!;
  let moveId = -1;
  let ox = 0;
  let oy = 0;
  move.addEventListener('pointerdown', (e) => {
    moveId = e.pointerId;
    move.setPointerCapture(e.pointerId);
    ox = e.clientX;
    oy = e.clientY;
    stick.style.translate = `${ox}px ${oy}px`;
    stick.classList.add('is-on');
  });
  move.addEventListener('pointermove', (e) => {
    if (e.pointerId !== moveId) return;
    const dx = e.clientX - ox;
    const dy = e.clientY - oy;
    const len = Math.min(STICK_R, Math.hypot(dx, dy)) / (Math.hypot(dx, dy) || 1);
    knob.style.translate = `${dx * len}px ${dy * len}px`;
    input.setStick(dx / STICK_R, -dy / STICK_R);
  });
  const stop = (e: PointerEvent) => {
    if (e.pointerId !== moveId) return;
    moveId = -1;
    input.setStick(0, 0);
    knob.style.translate = '';
    stick.classList.remove('is-on');
  };
  move.addEventListener('pointerup', stop);
  move.addEventListener('pointercancel', stop);

  const look = ui.querySelector<HTMLElement>('.touch__zone--look')!;
  const last = new Map<number, [number, number]>();
  look.addEventListener('pointerdown', (e) => {
    look.setPointerCapture(e.pointerId);
    last.set(e.pointerId, [e.clientX, e.clientY]);
  });
  look.addEventListener('pointermove', (e) => {
    const p = last.get(e.pointerId);
    if (!p) return;
    input.look((e.clientX - p[0]) * LOOK_SPEED, (e.clientY - p[1]) * LOOK_SPEED);
    last.set(e.pointerId, [e.clientX, e.clientY]);
  });
  const lift = (e: PointerEvent) => last.delete(e.pointerId);
  look.addEventListener('pointerup', lift);
  look.addEventListener('pointercancel', lift);

  ui.querySelectorAll<HTMLButtonElement>('.touch__btn').forEach((btn, i) => {
    const code = BUTTONS[i][1];
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      btn.classList.add('is-down');
      input.press(code);
    });
    const up = () => {
      btn.classList.remove('is-down');
      input.release(code);
    };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  });
  ui.querySelector('.touch__pause')!.addEventListener('click', onPause);
}
