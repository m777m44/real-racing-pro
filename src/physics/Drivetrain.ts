/**
 * Drivetrain — 6-speed gearbox plus reverse, clutch and torque curve.
 */
export class Drivetrain {
  private static readonly GEAR_RATIOS: readonly number[] = [3.4, 2.1, 1.45, 1.05, 0.82, 0.65];
  private static readonly FINAL_DRIVE = 3.9;
  private static readonly WHEEL_RADIUS = 0.34;

  private currentGear = 1;
  private rpm = 0;
  private readonly maxRpm: number;
  private readonly peakTorque: number;

  constructor(peakTorque: number, maxRpm: number) {
    this.peakTorque = peakTorque;
    this.maxRpm = maxRpm;
  }

  get gear(): number {
    return this.currentGear;
  }

  get currentRpm(): number {
    return this.rpm;
  }

  /** Engine torque at the current rpm, following a smooth torque curve. */
  engineTorqueAt(rpm: number): number {
    const normalized = clamp01(rpm / this.maxRpm);
    const curve = Math.sin(Math.PI * normalized) ** 0.7;
    return this.peakTorque * curve;
  }

  /** Advances the gearbox and returns the engine rpm. */
  update(
    dt: number,
    wheelAngularSpeed: number,
    throttle: number,
    brake: number,
    handbrake: boolean
  ): number {
    const ratio = Drivetrain.GEAR_RATIOS[this.currentGear - 1] * Drivetrain.FINAL_DRIVE;
    const wheelSpeed = Math.abs(wheelAngularSpeed) * Drivetrain.WHEEL_RADIUS;
    const targetRpm = (wheelSpeed * ratio / Drivetrain.WHEEL_RADIUS) * (throttle > 0.01 ? 1 : 0.6);

    if (brake > 0.01 || handbrake) {
      this.rpm = Math.max(0, this.rpm - 900 * dt);
    } else {
      const rate = 2600 * dt;
      this.rpm += clamp(targetRpm - this.rpm, -rate, rate);
    }

    this.rpm = clamp(this.rpm, 0, this.maxRpm);

    if (this.rpm > this.maxRpm * 0.98 && throttle > 0.01) {
      this.shiftUp();
    } else if (this.rpm < 900 && this.currentGear > 1) {
      this.shiftDown();
    }

    return this.rpm;
  }

  private shiftUp(): void {
    if (this.currentGear < Drivetrain.GEAR_RATIOS.length) this.currentGear += 1;
  }

  private shiftDown(): void {
    if (this.currentGear > 1) this.currentGear -= 1;
  }

  /** Selects a gear explicitly (used by manual paddle shift). */
  setGear(gear: number): void {
    if (gear >= 1 && gear <= Drivetrain.GEAR_RATIOS.length) this.currentGear = gear;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
