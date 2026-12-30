/**
 * TouchSystem — نظام اللمس المتعدد للسيارات.
 * يدير joystick افتراضي، دواسات البنزين والفرامل، وأزرار التحكم.
 * يصدر إطار إدخال موحد (InputState) عبر EventBus.
 */
import { EventBus } from '../core/EventBus';
import type { InputState } from '../core/InputState';
import { clamp } from '../utils/Math';

export interface TouchConfig {
  sensitivity: number;
  deadZone: number;
  leftHanded: boolean;
  hapticsEnabled: boolean;
}

/** منطقة لمس نشطة تتبع معرف اللمسة (identifier). */
interface ActiveTouch {
  zone: 'joystick' | 'gas' | 'brake' | 'buttons';
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
}

/** نظام اللمس المتعدد للهواتف والأجهزة اللوحية. */
export class TouchSystem {
  private readonly eventBus: EventBus;
  private readonly config: TouchConfig;
  private readonly touches = new Map<number, ActiveTouch>();
  private readonly state: InputState = { steer: 0, throttle: 0, brake: 0, handbrake: false };
  private animationFrame: number | null = null;

  constructor(eventBus: EventBus, config: TouchConfig) {
    this.eventBus = eventBus;
    this.config = config;
    if (typeof window === 'undefined') return;
    this.bindEvents();
    this.startLoop();
  }

  /** لقطة من حالة الإدخال الحالية. */
  get currentState(): InputState {
    return { ...this.state };
  }

  private bindEvents(): void {
    window.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    window.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    window.addEventListener('touchend', this.handleTouchEnd);
    window.addEventListener('touchcancel', this.handleTouchEnd);
  }

  private readonly handleTouchStart = (event: TouchEvent): void => {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      this.registerTouch(touch.identifier, touch.clientX, touch.clientY);
    }
  };

  private readonly handleTouchMove = (event: TouchEvent): void => {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      const active = this.touches.get(touch.identifier);
      if (!active) continue;
      active.lastX = touch.clientX;
      active.lastY = touch.clientY;
    }
  };

  private readonly handleTouchEnd = (event: TouchEvent): void => {
    for (const touch of event.changedTouches) {
      this.touches.delete(touch.identifier);
    }
  };

  private registerTouch(identifier: number, x: number, y: number): void {
    const zone = this.classifyZone(x, y);
    this.touches.set(identifier, {
      zone,
      startX: x,
      startY: y,
      lastX: x,
      lastY: y,
    });
  }

  /** يحدد منطقة اللمس بناءً على موقع الشاشة واتجاه اليد. */
  private classifyZone(x: number, y: number): ActiveTouch['zone'] {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const isLeftSide = this.config.leftHanded ? x > width / 2 : x < width / 2;

    if (isLeftSide) return 'joystick';
    if (y < height * 0.6) return 'gas';
    if (y < height * 0.85) return 'brake';
    return 'buttons';
  }

  private startLoop(): void {
    const step = (): void => {
      this.updateState();
      this.animationFrame = requestAnimationFrame(step);
    };
    this.animationFrame = requestAnimationFrame(step);
  }

  /** يعيد ضبط الحالة ويطبق تأثيرات اللمسات النشطة ثم ينشرها. */
  private updateState(): void {
    this.state.steer = 0;
    this.state.throttle = 0;
    this.state.brake = 0;

    for (const active of this.touches.values()) {
      switch (active.zone) {
        case 'joystick':
          this.applyJoystick(active);
          break;
        case 'gas':
          this.state.throttle = 1;
          break;
        case 'brake':
          this.state.brake = 1;
          break;
        case 'buttons':
          // الأزرار تُدار عبر أحداث النقر المنفصلة
          break;
      }
    }

    this.eventBus.emit('input', this.state);
  }

  /** يحسب قيمة التوجيه من موضع اللمسة النسبية لنقطة البداية. */
  private applyJoystick(active: ActiveTouch): void {
    const dx = active.lastX - active.startX;
    const distance = Math.abs(dx);
    if (distance < this.config.deadZone) {
      this.state.steer = 0;
      return;
    }

    const direction = dx > 0 ? 1 : -1;
    const strength = clamp(distance / 100, 0, 1);
    this.state.steer = clamp(direction * strength * this.config.sensitivity, -1, 1);
  }

  /** يضبط حالة زر (فرامل يد، إعادة، نايترو) وينشر الحالة فوراً. */
  setButton(button: 'handbrake' | 'reset' | 'nitro', pressed: boolean): void {
    if (button === 'handbrake') {
      this.state.handbrake = pressed;
    }
    this.eventBus.emit('input', this.state);
  }

  /** يحدّث الإعدادات أثناء التشغيل (الحساسية، منطقة الميت، اتجاه اليد). */
  updateConfig(partial: Partial<TouchConfig>): void {
    Object.assign(this.config, partial);
  }

  /** يزيل المستمعين ويوقف حلقة التحديث. */
  destroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('touchstart', this.handleTouchStart);
      window.removeEventListener('touchmove', this.handleTouchMove);
      window.removeEventListener('touchend', this.handleTouchEnd);
      window.removeEventListener('touchcancel', this.handleTouchEnd);
    }
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    this.touches.clear();
  }
}
