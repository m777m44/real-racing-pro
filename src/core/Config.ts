export type QualityPreset = 'low' | 'medium' | 'high';

interface WindowWithCapacitor {
  Capacitor?: { isNativePlatform?: () => boolean };
}

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

/** Runtime configuration: fixed timestep, quality tier and platform detection. */
export class Config {
  readonly physicsFixedDt = 1 / 60;
  readonly maxSubSteps = 4;
  readonly quality: QualityPreset;
  readonly isNative: boolean;

  constructor() {
    this.quality = this.detectQuality();
    this.isNative =
      typeof window !== 'undefined' &&
      !!(window as WindowWithCapacitor).Capacitor?.isNativePlatform?.();
  }

  private detectQuality(): QualityPreset {
    if (typeof window === 'undefined') return 'medium';
    const memory = (navigator as NavigatorWithMemory).deviceMemory;
    if (memory !== undefined && memory <= 4) return 'low';
    if (window.matchMedia('(max-width: 900px)').matches) return 'medium';
    return 'high';
  }
}
