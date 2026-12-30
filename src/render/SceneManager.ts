import * as THREE from 'three';
import { EventBus } from '../core/EventBus';
import type { InputState } from '../core/InputState';
import { damp } from '../utils/Math';

interface BuiltCar {
  group: THREE.Group;
  wheels: THREE.Group[];
}

/** Holds the three.js scene, camera and the first drivable placeholder car. */
export class SceneManager {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private readonly eventBus: EventBus;
  private readonly car: THREE.Group;
  private readonly wheels: THREE.Group[] = [];
  private readonly inputState: InputState = { steer: 0, throttle: 0, brake: 0, handbrake: false };
  private carSpeed = 0;
  private readonly resizeHandler = (): void => this.onResize();

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0f);
    this.scene.fog = new THREE.Fog(0x0a0a0f, 80, 260);

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1200);
    this.camera.position.set(0, 3.4, 11);

    this.scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a1a1a, 1.1));

    const sun = new THREE.DirectionalLight(0xfff1dd, 2.4);
    sun.position.set(24, 34, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -50;
    sun.shadow.camera.right = 50;
    sun.shadow.camera.top = 50;
    sun.shadow.camera.bottom = -50;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 160;
    this.scene.add(sun);

    this.scene.add(this.buildGround());

    const built = this.buildCar();
    this.car = built.group;
    this.wheels.push(...built.wheels);
    this.scene.add(this.car);

    eventBus.on('input', this.handleInput);
    window.addEventListener('resize', this.resizeHandler);
  }

  /** Advances kinematic simulation steps (real vehicle physics lands in M2). */
  updatePhysics(_dt: number): void {
    // Vehicle physics integration is implemented in M2; the placeholder car is kinematic here.
  }

  /** Updates car motion, wheel spin and the chase camera. */
  updateRender(dt: number, _alpha: number): void {
    const forward = this.inputState.throttle - this.inputState.brake;
    this.carSpeed = damp(this.carSpeed, forward * 26, 2.5, dt);

    this.car.position.z += this.carSpeed * dt;
    if (this.car.position.z > 190) this.car.position.z -= 380;

    const steerAmount = this.inputState.steer * Math.min(1, Math.abs(this.carSpeed) / 12) * 0.5;
    this.car.rotation.y += steerAmount * dt * 3;

    const wheelSpin = this.carSpeed * dt * 6;
    for (const wheel of this.wheels) wheel.rotation.z += wheelSpin;

    const targetX = this.car.position.x - this.car.rotation.y * 3;
    const targetZ = this.car.position.z + 11;
    this.camera.position.x = damp(this.camera.position.x, targetX, 5, dt);
    this.camera.position.y = damp(this.camera.position.y, 3.4, 5, dt);
    this.camera.position.z = damp(this.camera.position.z, targetZ, 5, dt);
    this.camera.lookAt(this.car.position.x, 0.8, this.car.position.z - 3);
  }

  private readonly handleInput = (state: InputState): void => {
    this.inputState.steer = state.steer;
    this.inputState.throttle = state.throttle;
    this.inputState.brake = state.brake;
    this.inputState.handbrake = state.handbrake;
  };

  private onResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  /** Road, lane markings and the asphalt surface. */
  private buildGround(): THREE.Group {
    const group = new THREE.Group();

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 1, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 400),
      new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.9, metalness: 0.05 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.z = 20;
    road.receiveShadow = true;
    group.add(road);

    const lineMaterial = new THREE.MeshStandardMaterial({
      color: 0xe8e8e8,
      roughness: 0.8,
      metalness: 0,
    });
    for (let z = -160; z <= 160; z += 40) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 4), lineMaterial);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.02, z);
      group.add(dash);
    }

    return group;
  }

  /** Low-poly placeholder car: body, cabin and four steerable wheels. */
  private buildCar(): BuiltCar {
    const group = new THREE.Group();
    const wheels: THREE.Group[] = [];

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xd81f26,
      metalness: 0.85,
      roughness: 0.25,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2, 0.7, 4.2), bodyMaterial);
    body.position.y = 0.75;
    body.castShadow = true;
    group.add(body);

    const cabinMaterial = new THREE.MeshStandardMaterial({
      color: 0x111111,
      metalness: 0.9,
      roughness: 0.15,
    });
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 1.8), cabinMaterial);
    cabin.position.set(0, 1.35, -0.2);
    group.add(cabin);

    const tireMaterial = new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,
      roughness: 0.95,
      metalness: 0.1,
    });
    const rimMaterial = new THREE.MeshStandardMaterial({
      color: 0xb0b5bd,
      metalness: 1,
      roughness: 0.25,
    });

    const positions: ReadonlyArray<readonly [number, number, number]> = [
      [-1.15, 0.35, 1.45],
      [1.15, 0.35, 1.45],
      [-1.15, 0.35, -1.45],
      [1.15, 0.35, -1.45],
    ];

    for (const [x, y, z] of positions) {
      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 24), tireMaterial);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 16), rimMaterial);
      rim.rotation.x = Math.PI / 2;
      wheel.add(tire, rim);
      wheel.position.set(x, y, z);
      group.add(wheel);
      wheels.push(wheel);
    }

    return { group, wheels };
  }

  /** Releases every geometry and material owned by the scene. */
  dispose(): void {
    this.eventBus.off('input', this.handleInput);
    window.removeEventListener('resize', this.resizeHandler);

    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) material.dispose();
      }
    });

    this.scene.clear();
  }
}
