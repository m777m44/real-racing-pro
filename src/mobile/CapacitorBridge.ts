import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { KeepAwake } from '@capacitor/keep-awake';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';

/** Bridges web code to Capacitor plugins, no-op on the web build. */
export class CapacitorBridge {
  /** Hides the splash screen, locks landscape and keeps the device awake. */
  static async init(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;

    try {
      await SplashScreen.hide();
    } catch {
      // The splash screen may already be hidden when the webview mounts.
    }

    try {
      await StatusBar.setOverlaysWebView({ overlays: false });
      await StatusBar.setStyle({ style: 'DARK' });
    } catch {
      // Status bar styling is cosmetic; the race must still start.
    }

    try {
      await ScreenOrientation.lock({ orientation: 'LANDSCAPE' });
    } catch {
      // Orientation locking is unsupported on some devices.
    }

    try {
      await KeepAwake.enable();
    } catch {
      // Falling back to the OS power manager is acceptable.
    }
  }

  /** Heavy haptic pulse used on hard impacts. */
  static async impact(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Heavy });
    } catch {
      // Haptics are optional feedback.
    }
  }
}
