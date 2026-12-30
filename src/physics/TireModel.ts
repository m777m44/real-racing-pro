/**
 * TireModel — simplified Pacejka-style tire forces.
 */
export class TireModel {
  private readonly peakFriction = 1.0;

  slipRatio(wheelSpeed: number, vehicleSpeed: number, _radius: number): number {
    const denom = Math.max(Math.abs(vehicleSpeed), 0.1);
    return (wheelSpeed - vehicleSpeed) / denom;
  }

  slipAngle(wheelSpeed: number, vehicleSpeed: number, _radius: number): number {
    return Math.atan2(wheelSpeed, Math.max(Math.abs(vehicleSpeed), 0.1));
  }

  longitudinalForce(slip: number, load: number): number {
    const s = Math.min(1, Math.abs(slip));
    return this.peakFriction * load * (s / (0.1 + s));
  }

  lateralForce(slip: number, load: number): number {
    const a = Math.min(1, Math.abs(slip));
    return this.peakFriction * load * (a / (0.15 + a));
  }
}
