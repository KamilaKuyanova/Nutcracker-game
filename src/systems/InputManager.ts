export class InputManager {
  private readonly down = new Set<string>();
  private readonly pressed = new Set<string>();
  private dx = 0;
  private dy = 0;
  private wheel = 0;
  private readonly stick = { x: 0, y: 0 };
  enabled = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get locked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  requestLock(): void {
    if (this.locked || !this.canvas.requestPointerLock) return;
    const res = this.canvas.requestPointerLock() as unknown;
    if (res instanceof Promise) res.catch(() => {});
  }

  exitLock(): void {
    if (this.locked) document.exitPointerLock();
  }

  isDown(code: string): boolean {
    return this.enabled && this.down.has(code);
  }

  wasPressed(code: string): boolean {
    return this.enabled && this.pressed.has(code);
  }

  moveAxis(): { x: number; y: number } {
    if (this.enabled && (this.stick.x || this.stick.y)) return { ...this.stick };
    let x = 0;
    let y = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y += 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    const len = Math.hypot(x, y);
    return len > 1 ? { x: x / len, y: y / len } : { x, y };
  }

  get run(): boolean {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.85;
  }
  get jump(): boolean {
    return this.wasPressed('Space');
  }
  get attack(): boolean {
    return this.wasPressed('Mouse0');
  }
  get special(): boolean {
    return this.wasPressed('Mouse2') || this.wasPressed('KeyX');
  }
  get dodge(): boolean {
    return this.wasPressed('KeyC');
  }
  get build(): boolean {
    return this.wasPressed('KeyQ');
  }
  get dig(): boolean {
    return this.isDown('KeyF');
  }
  get interact(): boolean {
    return this.wasPressed('KeyE');
  }

  press(code: string): void {
    if (!this.down.has(code)) this.pressed.add(code);
    this.down.add(code);
  }
  release(code: string): void {
    this.down.delete(code);
  }
  look(dx: number, dy: number): void {
    this.dx += dx;
    this.dy += dy;
  }
  setStick(x: number, y: number): void {
    const len = Math.hypot(x, y);
    this.stick.x = len > 1 ? x / len : x;
    this.stick.y = len > 1 ? y / len : y;
  }

  mouseDelta(): { x: number; y: number } {
    return { x: this.dx, y: this.dy };
  }

  wheelDelta(): number {
    return this.wheel;
  }

  endFrame(): void {
    this.pressed.clear();
    this.dx = 0;
    this.dy = 0;
    this.wheel = 0;
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!this.down.has(e.code)) this.pressed.add(e.code);
    this.down.add(e.code);
  };
  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
  };
  private readonly onBlur = (): void => {
    this.down.clear();
  };
  private readonly onMouseDown = (e: MouseEvent): void => {
    const code = `Mouse${e.button}`;
    if (!this.locked) return;
    this.down.add(code);
    this.pressed.add(code);
  };
  private readonly onMouseUp = (e: MouseEvent): void => {
    this.down.delete(`Mouse${e.button}`);
  };
  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.locked) return;
    this.dx += e.movementX;
    this.dy += e.movementY;
  };
  private readonly onWheel = (e: WheelEvent): void => {
    this.wheel += Math.sign(e.deltaY);
  };
}
