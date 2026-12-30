/** Minimal on-screen FPS readout used while tuning the frame budget. */
export class DebugOverlay {
  private readonly element: HTMLDivElement;
  private frames = 0;
  private accumulator = 0;

  constructor() {
    this.element = document.createElement('div');
    this.element.style.position = 'fixed';
    this.element.style.top = '8px';
    this.element.style.left = '8px';
    this.element.style.padding = '6px 10px';
    this.element.style.font = '12px/1.4 ui-monospace, monospace';
    this.element.style.color = '#7ef';
    this.element.style.background = 'rgba(0, 0, 0, 0.55)';
    this.element.style.borderRadius = '6px';
    this.element.style.pointerEvents = 'none';
    this.element.style.zIndex = '9999';
    this.element.textContent = 'FPS: --';
    document.body.appendChild(this.element);
  }

  /** Accumulates frames and refreshes the readout twice per second. */
  update(dt: number): void {
    this.frames += 1;
    this.accumulator += dt;
    if (this.accumulator < 0.5) return;
    const fps = Math.round(this.frames / this.accumulator);
    this.element.textContent = `FPS: ${fps}`;
    this.frames = 0;
    this.accumulator = 0;
  }

  /** Removes the overlay from the DOM. */
  dispose(): void {
    this.element.remove();
  }
}
