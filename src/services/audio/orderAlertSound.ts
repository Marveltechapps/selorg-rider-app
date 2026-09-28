/**
 * Looping order-alert sound.
 *
 * Requires react-native-sound + a bundled audio file:
 *   Android → android/app/src/main/res/raw/order_alert.wav
 *   iOS     → add order_alert.wav to Xcode project (Copy Bundle Resources)
 *
 * Android resolves this through `Resources.getIdentifier(name, "raw", pkg)`,
 * which rejects a name containing a dot — so the extension must be stripped
 * there. iOS looks the file up in the bundle and needs the full filename.
 *
 * If the library is not linked the service is silently no-op so the rest of the
 * incoming-order flow still works.
 */
import {Platform} from 'react-native';

const ALERT_FILENAME = Platform.OS === 'android' ? 'order_alert' : 'order_alert.wav';

type SoundClass = {
  new (
    filename: string,
    basePath: string | null | number,
    cb: (err: unknown) => void,
  ): SoundInstance;
  MAIN_BUNDLE: number;
  setCategory(category: string, mixWithOthers?: boolean): void;
};

type SoundInstance = {
  setNumberOfLoops(n: number): void;
  play(cb?: (success: boolean) => void): void;
  stop(cb?: () => void): void;
  release(): void;
};

function loadSoundLib(): SoundClass | null {
  try {
    const mod = require('react-native-sound') as {default?: SoundClass} | SoundClass;
    const SoundLib = (mod as {default?: SoundClass}).default ?? (mod as SoundClass);
    return typeof SoundLib === 'function' ? SoundLib : null;
  } catch {
    return null;
  }
}

class OrderAlertSound {
  private instance: SoundInstance | null = null;
  private active = false;

  start(): void {
    if (this.active) {
      return;
    }
    const SoundLib = loadSoundLib();
    if (!SoundLib) {
      return;
    }
    try {
      SoundLib.setCategory('Playback', true);
    } catch {
      // older versions may not support this
    }
    this.active = true;
    this.instance = new SoundLib(
      ALERT_FILENAME,
      SoundLib.MAIN_BUNDLE,
      (err: unknown) => {
        if (err || !this.instance) {
          this.active = false;
          return;
        }
        this.instance.setNumberOfLoops(-1);
        this.instance.play(success => {
          if (!success) {
            this.active = false;
          }
        });
      },
    );
  }

  stop(): void {
    if (!this.active) {
      return;
    }
    this.active = false;
    if (this.instance) {
      this.instance.stop(() => {
        this.instance?.release();
        this.instance = null;
      });
    }
  }
}

export const orderAlertSound = new OrderAlertSound();
