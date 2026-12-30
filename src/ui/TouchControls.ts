/**
 * TouchControls — واجهة اللمس المرئية (UI) مدمجة فوق مشهد Three.js.
 * تشمل joystick، دواسات، أزرار فرامل يد وإعادة ونايترو.
 * تدعم التخصيص السريع لاتجاه اليد (يسار/يمين).
 */
import { CapacitorBridge } from '../mobile/CapacitorBridge';
import { TouchSystem } from '../systems/TouchSystem';

export interface TouchControlsConfig {
  sensitivity: number;
  deadZone: number;
  leftHanded: boolean;
  hapticsEnabled: boolean;
}

/** عناصر التحكم باللمس المرئية. */
export class TouchControls {
  private readonly container: HTMLElement;
  private readonly touchSystem: TouchSystem;
  private readonly joystick: HTMLElement;
  private readonly joystickKnob: HTMLElement;
  private readonly gasPedal: HTMLElement;
  private readonly brakePedal: HTMLElement;
  private readonly handbrakeBtn: HTMLElement;
  private readonly resetBtn: HTMLElement;
  private readonly nitroBtn: HTMLElement;

  constructor(touchSystem: TouchSystem, config: TouchControlsConfig) {
    this.touchSystem = touchSystem;
    this.container = this.createContainer();
    document.body.appendChild(this.container);

    this.joystick = this.createJoystick();
    this.joystickKnob = this.createJoystickKnob();
    this.joystick.appendChild(this.joystickKnob);
    this.container.appendChild(this.joystick);

    this.gasPedal = this.createPedal('gas', 'بنزين');
    this.brakePedal = this.createPedal('brake', 'فرامل');
    this.container.appendChild(this.gasPedal);
    this.container.appendChild(this.brakePedal);

    this.handbrakeBtn = this.createButton('handbrake', 'فرامل يد', 'HB');
    this.resetBtn = this.createButton('reset', 'إعادة', 'R');
    this.nitroBtn = this.createButton('nitro', 'نايترو', 'N');

    this.container.appendChild(this.handbrakeBtn);
    this.container.appendChild(this.resetBtn);
    this.container.appendChild(this.nitroBtn);

    this.bindButtonEvents();
    this.applyLayout(config);
  }

  private createContainer(): HTMLElement {
    const el = document.createElement('div');
    el.id = 'touch-controls';
    el.style.position = 'absolute';
    el.style.inset = '0';
    el.style.pointerEvents = 'none';
    el.style.zIndex = '100';
    el.style.touchAction = 'none';
    el.style.userSelect = 'none';
    el.style.webkitUserSelect = 'none';
    el.style.webkitTapHighlightColor = 'transparent';
    return el;
  }

  private createJoystick(): HTMLElement {
    const el = document.createElement('div');
    el.id = 'touch-joystick';
    el.style.position = 'absolute';
    el.style.width = '150px';
    el.style.height = '150px';
    el.style.background = 'rgba(255, 255, 255, 0.14)';
    el.style.border = '2px solid rgba(255, 255, 255, 0.35)';
    el.style.borderRadius = '50%';
    el.style.backdropFilter = 'blur(10px)';
    el.style.touchAction = 'none';
    el.style.pointerEvents = 'auto';
    return el;
  }

  private createJoystickKnob(): HTMLElement {
    const el = document.createElement('div');
    el.id = 'touch-joystick-knob';
    el.style.position = 'absolute';
    el.style.width = '70px';
    el.style.height = '70px';
    el.style.background = 'rgba(126, 239, 255, 0.7)';
    el.style.borderRadius = '50%';
    el.style.top = '50%';
    el.style.left = '50%';
    el.style.transform = 'translate(-50%, -50%)';
    el.style.touchAction = 'none';
    el.style.pointerEvents = 'none';
    return el;
  }

  private createPedal(id: string, label: string): HTMLElement {
    const el = document.createElement('div');
    el.id = `touch-${id}`;
    el.style.position = 'absolute';
    el.style.width = '130px';
    el.style.height = '190px';
    el.style.background = 'rgba(255, 255, 255, 0.12)';
    el.style.border = '1px solid rgba(255, 255, 255, 0.25)';
    el.style.borderRadius = '28px';
    el.style.backdropFilter = 'blur(10px)';
    el.style.display = 'flex';
    el.style.flexDirection = 'column';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.color = '#7ef';
    el.style.font = 'bold 17px ui-sans-serif, system-ui, sans-serif';
    el.style.touchAction = 'none';
    el.style.pointerEvents = 'auto';
    el.textContent = label;
    return el;
  }

  private createButton(id: string, ariaLabel: string, text: string): HTMLElement {
    const el = document.createElement('button');
    el.id = `touch-${id}`;
    el.type = 'button';
    el.setAttribute('aria-label', ariaLabel);
    el.style.position = 'absolute';
    el.style.width = '72px';
    el.style.height = '72px';
    el.style.background = 'rgba(255, 255, 255, 0.16)';
    el.style.border = '1px solid rgba(255, 255, 255, 0.35)';
    el.style.borderRadius = '50%';
    el.style.color = '#fff';
    el.style.font = 'bold 19px ui-sans-serif, system-ui, sans-serif';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.touchAction = 'none';
    el.style.pointerEvents = 'auto';
    el.textContent = text;
    return el;
  }

  private bindButtonEvents(): void {
    const press = (id: 'handbrake' | 'reset' | 'nitro') => (): void => {
      this.touchSystem.setButton(id, true);
      void CapacitorBridge.impact();
    };
    const release = (id: 'handbrake' | 'reset' | 'nitro') => (): void => {
      this.touchSystem.setButton(id, false);
    };

    const wire = (el: HTMLElement, id: 'handbrake' | 'reset' | 'nitro'): void => {
      el.addEventListener('touchstart', press(id), { passive: false });
      el.addEventListener('touchend', release(id), { passive: false });
      el.addEventListener('mousedown', press(id));
      el.addEventListener('mouseup', release(id));
    };

    wire(this.handbrakeBtn, 'handbrake');
    wire(this.resetBtn, 'reset');
    wire(this.nitroBtn, 'nitro');
  }

  /** يرتب العناصر على الشاشة حسب اتجاه اليد وأبعاد النافذة. */
  private applyLayout(config: TouchControlsConfig): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const side = config.leftHanded ? width - 190 : 40;
    const opposite = config.leftHanded ? 40 : width - 170;

    this.joystick.style.left = `${side}px`;
    this.joystick.style.top = `${height - 250}px`;

    this.gasPedal.style.left = `${opposite}px`;
    this.gasPedal.style.top = `${height - 440}px`;
    this.brakePedal.style.left = `${opposite}px`;
    this.brakePedal.style.top = `${height - 240}px`;

    const btnX = config.leftHanded ? 40 : width - 110;
    this.handbrakeBtn.style.left = `${btnX}px`;
    this.handbrakeBtn.style.top = `${height - 340}px`;
    this.resetBtn.style.left = `${btnX}px`;
    this.resetBtn.style.top = `${height - 260}px`;
    this.nitroBtn.style.left = `${btnX}px`;
    this.nitroBtn.style.top = `${height - 180}px`;
  }

  /** يعيد ترتيب الواجهة عند تغيير الحجم أو تخصيص التخطيط. */
  updateLayout(config: TouchControlsConfig): void {
    this.applyLayout(config);
  }

  /** يزيل كل عناصر واجهة اللمس من DOM. */
  destroy(): void {
    this.container.remove();
  }
}
