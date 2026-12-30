/**
 * DamageModel — gradual performance loss from impacts and hard use.
 */
export class DamageModel {
  private engineDamage = 0;
  private chassisDamage = 0;
  private gearboxDamage = 0;
  private tireDamage = 0;
  private suspensionDamage = 0;

  get multiplier(): number {
    return 1 - this.engineDamage * 0.45 - this.gearboxDamage * 0.25 - this.tireDamage * 0.15;
  }

  get engine(): number {
    return this.engineDamage;
  }

  get chassis(): number {
    return this.chassisDamage;
  }

  get gearbox(): number {
    return this.gearboxDamage;
  }

  get tires(): number {
    return this.tireDamage;
  }

  get suspension(): number {
    return this.suspensionDamage;
  }

  /** Accumulates damage based on speed and handbrake use. */
  update(speed: number, handbrake: boolean): void {
    const stress = Math.min(1, Math.abs(speed) / 60);
    this.engineDamage = clamp01(this.engineDamage + stress * 0.0004);
    this.gearboxDamage = clamp01(this.gearboxDamage + stress * 0.0002);
    this.tireDamage = clamp01(this.tireDamage + (handbrake ? 0.002 : stress * 0.0001));
    this.suspensionDamage = clamp01(this.suspensionDamage + stress * 0.00015);
    this.chassisDamage = clamp01(this.chassisDamage + stress * 0.0001);
  }

  /** Applies a single impact impulse scaled by severity. */
  impact(severity: number): void {
    const amount = clamp01(severity);
    this.engineDamage = clamp01(this.engineDamage + amount * 0.08);
    this.chassisDamage = clamp01(this.chassisDamage + amount * 0.12);
    this.gearboxDamage = clamp01(this.gearboxDamage + amount * 0.06);
    this.tireDamage = clamp01(this.tireDamage + amount * 0.1);
    this.suspensionDamage = clamp01(this.suspensionDamage + amount * 0.1);
  }

  /** Resets every damage counter. */
  reset(): void {
    this.engineDamage = 0;
    this.chassisDamage = 0;
    this.gearboxDamage = 0;
    this.tireDamage = 0;
    this.suspensionDamage = 0;
  }

  /** True when the engine is destroyed. */
  isDestroyed(): boolean {
    return this.engineDamage >= 1;
  }
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
