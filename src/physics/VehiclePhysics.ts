/**
 * VehiclePhysics — kinematic vehicle model with wheel slip, suspension,
 * drivetrain, damage and weight transfer. Deterministic and testable.
 */
import { clamp, degToRad } from '../utils/Math';
import { TireModel } from './TireModel';
import { Suspension } from './Suspension';
import { Drivetrain } from './Drivetrain';
import { DamageModel } from './Damage';

export interface VehicleSpec {
  mass: number;
  wheelbase: number;
  trackWidth: number;
  wheelRadius: number;
  engineTorque: number;
  maxRpm: number;
  dragCoefficient: number;
  frontalArea: number;
  downforceCoefficient: number;
  brakeTorque: number;
  handbrakeTorque: number;
  initialSpeed?: number;
}

/** Full state of the vehicle, exposed to the renderer and the HUD. */
export interface VehicleState {
  position: { x: number; y: number; z: number };
  heading: number;
  speed: number;
  rpm: number;
  gear: number;
  throttle: number;
  brake: number;
  handbrake: boolean;
  steering: number;
  wheelSlip: number[];
  damageMultiplier: number;
  flipped: boolean;
}

/** Kinematic vehicle with simplified tire forces and suspension. */
export class VehiclePhysics {
  private readonly spec: VehicleSpec;
  private readonly tires: TireModel[];
  private readonly suspensions: Suspension[];
  private readonly drivetrain: Drivetrain;
  private readonly damage: DamageModel;

  private position = { x: 0, y: 0, z: 0 };
  private heading = 0;
  private speed = 0;
  private rpm = 0;
  private gear = 1;
  private steering = 0;
  private throttle = 0;
  private brake = 0;
  private handbrake = false;
  private wheelSlip: number[] = [0, 0, 0, 0];
  private flipped = false;

  constructor(spec: VehicleSpec) {
    this.spec = spec;
    this.tires = [new TireModel(), new TireModel(), new TireModel(), new TireModel()];
    this.suspensions = [
      new Suspension(spec.wheelRadius, 0.9, 3.2, 0.12),
      new Suspension(spec.wheelRadius, 0.9, 3.2, 0.12),
      new Suspension(spec.wheelRadius, 0.9, 3.2, 0.12),
      new Suspension(spec.wheelRadius, 0.9, 3.2, 0.12),
    ];
    this.drivetrain = new Drivetrain(spec.engineTorque, spec.maxRpm);
    this.damage = new DamageModel();
    this.speed = spec.initialSpeed ?? 0;
  }

  /** Applies normalized controls and advances the simulation by dt. */
  update(dt: number, input: {
    steer: number;
    throttle: number;
    brake: number;
    handbrake: boolean;
  }): VehicleState {
    this.throttle = clamp(input.throttle, 0, 1);
    this.brake = clamp(input.brake, 0, 1);
    this.handbrake = input.handbrake;
    this.steering = clamp(input.steer, -1, 1);

    const dtSafe = Math.max(dt, 1e-4);
    const forward = this.forwardVector();
    const right = this.rightVector();

    const wheelSpeeds = this.computeWheelSpeeds();
    const longitudinal = this.computeLongitudinalForces(wheelSpeeds, forward);
    const lateral = this.computeLateralForces(wheelSpeeds, right);

    const mass = this.spec.mass * this.damage.multiplier;
    const acceleration = (longitudinal + lateral) / mass;
    this.speed += acceleration * dtSafe;
    this.speed = clamp(this.speed, -this.spec.mass * 40, this.spec.mass * 60);

    const steeringTorque = this.steering * 420 * this.damage.multiplier;
    this.heading += (steeringTorque / mass) * dtSafe;

    this.updateDrivetrain(dtSafe);
    this.updateSuspension(dtSafe);
    this.updateDamage();

    if (Math.abs(this.speed) < 0.05 && Math.abs(this.steering) < 0.01) {
      this.heading = this.heading;
    }

    return this.snapshot();
  }

  private forwardVector(): { x: number; z: number } {
    return { x: Math.sin(this.heading), z: Math.cos(this.heading) };
  }

  private rightVector(): { x: number; z: number } {
    return { x: Math.cos(this.heading), z: -Math.sin(this.heading) };
  }

  private computeWheelSpeeds(): number[] {
    const forward = this.forwardVector();
    const right = this.rightVector();
    const speeds: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const lateralOffset = (i < 2 ? -1 : 1) * this.spec.trackWidth / 2;
      const vx = this.speed * forward.x + lateralOffset * right.x;
      const vz = this.speed * forward.z + lateralOffset * right.z;
      speeds.push(Math.hypot(vx, vz));
    }
    return speeds;
  }

  private computeLongitudinalForces(wheelSpeeds: number[], forward: { x: number; z: number }): { x: number; z: number } {
    const driveTorque = this.drivetrain.engineTorqueAt(this.rpm) * this.throttle;
    const brakeTorque = this.spec.brakeTorque * this.brake;
    const handbrakeTorque = this.handbrake ? this.spec.handbrakeTorque : 0;

    let totalX = 0;
    let totalZ = 0;

    for (let i = 0; i < 4; i += 1) {
      const isDrive = i < 2;
      const force = isDrive ? driveTorque / 2 : 0;
      const brakeForce = brakeTorque / 4 + handbrakeTorque / 2;
      const slip = this.tires[i].slipRatio(wheelSpeeds[i], this.speed, this.spec.wheelRadius);
      const friction = this.tires[i].longitudinalForce(slip, 1);
      const combined = (force + brakeForce) * friction;
      totalX += combined * forward.x;
      totalZ += combined * forward.z;
      this.wheelSlip[i] = slip;
    }

    return { x: totalX, z: totalZ };
  }

  private computeLateralForces(wheelSpeeds: number[], right: { x: number; z: number }): { x: number; z: number } {
    const lateralForce = this.steering * 900 * this.damage.multiplier;
    let totalX = 0;
    let totalZ = 0;

    for (let i = 0; i < 4; i += 1) {
      const slip = this.tires[i].slipAngle(wheelSpeeds[i], this.speed, this.spec.wheelRadius);
      const friction = this.tires[i].lateralForce(slip, 1);
      const combined = lateralForce * friction;
      totalX += combined * right.x;
      totalZ += combined * right.z;
      this.wheelSlip[i] = slip;
    }

    return { x: totalX, z: totalZ };
  }

  private updateDrivetrain(dt: number): void {
    const wheelAngularSpeed = Math.abs(this.speed) / this.spec.wheelRadius;
    this.rpm = this.drivetrain.update(dt, wheelAngularSpeed, this.throttle, this.brake, this.handbrake);
    this.gear = this.drivetrain.gear;
  }

  private updateSuspension(dt: number): void {
    for (let i = 0; i < 4; i += 1) {
      this.suspensions[i].update(dt, 0, this.spec.wheelRadius);
    }
  }

  private updateDamage(): void {
    this.damage.update(this.speed, this.handbrake);
    if (this.damage.isDestroyed()) this.flipped = true;
  }

  private snapshot(): VehicleState {
    return {
      position: { ...this.position },
      heading: this.heading,
      speed: this.speed,
      rpm: this.rpm,
      gear: this.gear,
      throttle: this.throttle,
      brake: this.brake,
      handbrake: this.handbrake,
      steering: this.steering,
      wheelSlip: [...this.wheelSlip],
      damageMultiplier: this.damage.multiplier,
      flipped: this.flipped,
    };
  }

  /** Teleports the vehicle to a new heading and zeroes its speed. */
  reset(heading = 0): void {
    this.heading = heading;
    this.speed = 0;
    this.rpm = 0;
    this.gear = 1;
    this.flipped = false;
    this.damage.reset();
  }

  /** Exposes the damage model for the HUD. */
  get damageModel(): DamageModel {
    return this.damage;
  }

  /** Exposes the drivetrain for gear display. */
  get drivetrainModel(): Drivetrain {
    return this.drivetrain;
  }

  /** Exposes the tire models for debugging. */
  get tireModels(): TireModel[] {
    return this.tires;
  }

  /** Exposes the suspension models for debugging. */
  get suspensionModels(): Suspension[] {
    return this.suspensions;
  }
}

// Re-exported for convenience in tests and tooling.
export { degToRad };
