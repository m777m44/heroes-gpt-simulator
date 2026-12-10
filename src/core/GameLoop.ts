import { eventBus } from './EventBus';

const PHYSICS_DT = 1 / 120;
const MAX_FRAME_TIME = 0.1;

export class GameLoop {
  private lastTime = 0;
  private accumulator = 0;
  private isRunning = false;
  private animationFrameId: number | null = null;

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.loop();
    eventBus.emit('engine:ready', undefined);
  }

  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) cancelAnimationFrame(this.animationFrameId);
  }

  private loop = (): void => {
    if (!this.isRunning) return;
    const currentTime = performance.now();
    let frameTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;
    if (frameTime > MAX_FRAME_TIME) frameTime = MAX_FRAME_TIME;

    this.accumulator += frameTime;
    while (this.accumulator >= PHYSICS_DT) {
      eventBus.emit('physics:step', { delta: PHYSICS_DT });
      this.accumulator -= PHYSICS_DT;
    }

    eventBus.emit('render:frame', { delta: frameTime });
    this.animationFrameId = requestAnimationFrame(this.loop);
  };
}