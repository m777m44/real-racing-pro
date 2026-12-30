import { Config } from './Config';
import { DebugOverlay } from '../utils/Debug';
import { Renderer } from '../render/Renderer';
import { SceneManager } from '../render/SceneManager';
import { InputSystem } from '../systems/InputSystem';

/** Fixed-timestep game loop with render interpolation and a frame readout. */
export class GameLoop {
  private readonly renderer: Renderer;
  private readonly scene: SceneManager;
  private readonly input: InputSystem;
  private readonly config: Config;
  private readonly debug = new DebugOverlay();

  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private running = false;

  constructor(renderer: Renderer, scene: SceneManager, input: InputSystem, config: Config) {
    this.renderer = renderer;
    this.scene = scene;
    this.input = input;
    this.config = config;
  }

  /** Starts the loop. No-op when already running. */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  /** Stops the loop and cancels the pending frame. */
  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly loop = (now: number): void => {
    if (!this.running) return;

    const delta = Math.min((now - this.lastTime) / 1000, 0.25);
    this.lastTime = now;
    this.accumulator += delta;

    this.input.update(delta);

    let steps = 0;
    while (this.accumulator >= this.config.physicsFixedDt && steps < this.config.maxSubSteps) {
      this.scene.updatePhysics(this.config.physicsFixedDt);
      this.accumulator -= this.config.physicsFixedDt;
      steps += 1;
    }
    if (steps === this.config.maxSubSteps) this.accumulator = 0;

    const alpha = this.accumulator / this.config.physicsFixedDt;
    this.scene.updateRender(delta, alpha);
    this.renderer.render(this.scene.camera, this.scene.scene);
    this.debug.update(delta);

    this.rafId = requestAnimationFrame(this.loop);
  };

  /** Stops the loop and removes the debug overlay. */
  dispose(): void {
    this.stop();
    this.debug.dispose();
  }
}
