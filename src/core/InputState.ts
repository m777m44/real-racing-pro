/** Normalized player input frame shared by the input system and the simulation. */
export interface InputState {
  /** -1..1 steering output. */
  steer: number;
  /** 0..1 throttle. */
  throttle: number;
  /** 0..1 brake / reverse. */
  brake: number;
  /** Handbrake latch. */
  handbrake: boolean;
}
