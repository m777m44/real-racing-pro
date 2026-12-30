import * as THREE from 'three';

/** Thin WebGL wrapper: sizing, pixel ratio, tone mapping and teardown. */
export class Renderer {
  private readonly webgl: THREE.WebGLRenderer;
  private readonly resizeHandler = (): void => this.onResize();

  constructor(containerId = 'root') {
    const container = document.getElementById(containerId);
    if (!container) throw new Error(`Container #${containerId} not found`);

    this.webgl = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.webgl.setSize(window.innerWidth, window.innerHeight);
    this.webgl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.webgl.shadowMap.enabled = true;
    this.webgl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.webgl.outputColorSpace = THREE.SRGBColorSpace;
    this.webgl.toneMapping = THREE.ACESFilmicToneMapping;
    this.webgl.toneMappingExposure = 1.1;

    container.appendChild(this.webgl.domElement);
    window.addEventListener('resize', this.resizeHandler);
  }

  /** The canvas that must be attached to the DOM. */
  get domElement(): HTMLCanvasElement {
    return this.webgl.domElement;
  }

  /** Draws a single frame. */
  render(camera: THREE.Camera, scene: THREE.Scene): void {
    this.webgl.render(scene, camera);
  }

  private onResize(): void {
    this.webgl.setSize(window.innerWidth, window.innerHeight);
  }

  /** Releases the GL context and removes the canvas. */
  dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
    this.webgl.dispose();
    this.webgl.domElement.remove();
  }
}
