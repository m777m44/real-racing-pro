import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { TouchSystem } from '../systems/TouchSystem';
import { EventBus } from '../core/EventBus';

describe('TouchSystem', () => {
  let eventBus: EventBus;
  let touchSystem: TouchSystem;

  beforeEach(() => {
    eventBus = new EventBus();
    touchSystem = new TouchSystem(eventBus, {
      sensitivity: 1,
      deadZone: 10,
      leftHanded: false,
      hapticsEnabled: false,
    });
  });

  afterEach(() => {
    touchSystem.destroy();
  });

  it('يعيد حالة محايدة في البداية', () => {
    const state = touchSystem.currentState;
    expect(state.steer).toBe(0);
    expect(state.throttle).toBe(0);
    expect(state.brake).toBe(0);
    expect(state.handbrake).toBe(false);
  });

  it('يضبط فرامل اليد عبر setButton', () => {
    touchSystem.setButton('handbrake', true);
    expect(touchSystem.currentState.handbrake).toBe(true);
    touchSystem.setButton('handbrake', false);
    expect(touchSystem.currentState.handbrake).toBe(false);
  });

  it('يحدّث الإعدادات أثناء التشغيل دون أخطاء', () => {
    touchSystem.updateConfig({ sensitivity: 0.5, deadZone: 20 });
    expect(touchSystem.currentState.steer).toBe(0);
  });
});
