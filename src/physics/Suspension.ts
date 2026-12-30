/**
 * Suspension — simple spring-damper per wheel.
 */
export class Suspension {
  private readonly _radius: number;
  private readonly restLength: number;
  private readonly stiffness: number;
  private readonly damping: number;
  private travel = 0;
  private velocity = 0;

  constructor(radius: number, restLength: number, stiffness: number, damping: number) {
    this._radius = radius;
    this.restLength = restLength;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  update(dt: number, load: number, _wheelRadius: number): void {
    const force = -this.stiffness * this.travel - this.damping * this.velocity + load;
    const acceleration = force / 1;
    this.velocity += acceleration * dt;
    this.travel += this.velocity * dt;
    this.travel = Math.max(-0.1, Math.min(0.1, this.travel));
  }

  get currentTravel(): number {
    return this.travel;
  }
}
