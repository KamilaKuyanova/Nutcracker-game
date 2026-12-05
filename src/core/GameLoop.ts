export class GameLoop {
  private last = 0;
  private running = false;
  private frames = 0;
  private fpsTime = 0;
  fps = 0;

  constructor(private readonly tick: (dt: number, time: number) => void) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
  }

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    const dt = Math.max(0, Math.min((now - this.last) / 1000, 1 / 20));
    this.last = now;

    this.frames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 0.5) {
      this.fps = Math.round(this.frames / this.fpsTime);
      this.frames = 0;
      this.fpsTime = 0;
    }

    this.tick(dt, now / 1000);
    requestAnimationFrame(this.frame);
  };
}
