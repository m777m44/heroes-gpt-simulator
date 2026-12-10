import { GameLoop } from './core/GameLoop';
import { eventBus } from './core/EventBus';
import { RendererSystem } from './render/Renderer';
import { CarEntity } from './entities/Car';

class Game {
  private renderer: RendererSystem;
  private car: CarEntity;
  private loop: GameLoop;

  constructor() {
    console.log('[Game] Initializing RealRacing-Pro M1...');
    this.renderer = new RendererSystem();
    this.car = new CarEntity(this.renderer.scene);
    this.loop = new GameLoop();
    eventBus.on('physics:step', this.onPhysicsStep);
  }

  private onPhysicsStep = ({ delta }: { delta: number }): void => {
    this.car.update(delta);
  };

  public start(): void { this.loop.start(); }

  public destroy(): void {
    this.loop.stop();
    eventBus.off('physics:step', this.onPhysicsStep);
    this.car.dispose();
    this.renderer.dispose();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.start();
  window.addEventListener('beforeunload', () => game.destroy());
});