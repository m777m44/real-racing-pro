import { EventBus } from '../core/EventBus';
import type { InputState } from '../core/InputState';

/** Keyboard input layer; the touch layer lands in M3 and emits the same state. */
export class InputSystem {
  private readonly eventBus: EventBus;
  private readonly state: InputState = { steer: 0, throttle: 0, brake: 0, handbrake: false };
  private readonly keys = new Set<string>();

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  /** Snapshot of the current input frame. */
  get currentState(): InputState {
    return { ...this.state };
  }

  /** Publishes the input frame to the bus. */
  update(_dt: number): void {
    this.eventBus.emit('input', this.currentState);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.keys.add(event.code);
    this.syncFromKeys();
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
    this.syncFromKeys();
  };

  private readonly handleBlur = (): void => {
    this.keys.clear();
    this.syncFromKeys();
  };

  private syncFromKeys(): void {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    const up = this.keys.has('ArrowUp') || this.keys.has('KeyW');
    const down = this.keys.has('ArrowDown') || this.keys.has('KeyS');

    this.state.steer = (right ? 1 : 0) - (left ? 1 : 0);
    this.state.throttle = up ? 1 : 0;
    this.state.brake = down ? 1 : 0;
    this.state.handbrake = this.keys.has('Space');
  }
}
