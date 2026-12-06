import type { InputManager } from '../systems/InputManager';

// Контурные иконки 24x24, цвет берут у кнопки
const ICON = {
  dodge: '<path d="M4 15a8 8 0 0 1 14-6"/><path d="M18 4v5h-5"/><path d="M6 20h12"/>',
  frost: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  attack: '<path d="M19 4 9 14"/><path d="M19 4v4l-9 9"/><path d="m6 13 5 5"/><path d="m5 19 3-3"/>',
  dig: '<path d="M14 4l6 6"/><path d="M17 7 9 15"/><path d="M5 13l6 6-2.5 2.5a2 2 0 0 1-2.8 0L3.5 19.3a2 2 0 0 1 0-2.8z"/>',
  wall: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M12 9.7v4.6M6 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>',
  jump: '<path d="m6 12 6-6 6 6"/><path d="m6 18 6-6 6 6"/>',
  use: '<path d="M8 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17"/><path d="M5 21h14"/><circle cx="14.5" cy="12" r=".6" fill="currentColor"/>',
};
const BUTTONS: [keyof typeof ICON, string][] = [
  ['dodge', 'KeyC'],
  ['frost', 'Mouse2'],
  ['attack', 'Mouse0'],
  ['dig', 'KeyF'],
  ['wall', 'KeyQ'],
  ['jump', 'Space'],
  ['use', 'KeyE'],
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
    <div class="touch__btns">${BUTTONS.map(([name]) => `<button type="button" class="touch__btn touch__btn--${name}" aria-label="${name}"><svg viewBox="0 0 24 24">${ICON[name]}</svg></button>`).join('')}</div>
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
