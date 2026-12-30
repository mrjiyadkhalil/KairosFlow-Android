import { NativeModules, Platform } from "react-native";
import * as ScreenOrientation from "expo-screen-orientation";

interface FocusLockNativeModule {
  startLockTask: () => Promise<boolean>;
  stopLockTask: () => Promise<boolean>;
  isLockTaskActive?: () => Promise<boolean>;
  enterImmersive: () => Promise<boolean>;
  exitImmersive: () => Promise<boolean>;
  canScheduleExactAlarms?: () => Promise<boolean>;
  openExactAlarmSettings?: () => Promise<boolean>;
  isIgnoringBatteryOptimizations?: () => Promise<boolean>;
  requestIgnoreBatteryOptimizations?: () => Promise<boolean>;
  hasDndAccess?: () => Promise<boolean>;
  openDndSettings?: () => Promise<boolean>;
  setDndEnabled?: (enabled: boolean) => Promise<boolean>;
  openSecuritySettings?: () => Promise<boolean>;
  canDrawOverlays?: () => Promise<boolean>;
  openOverlaySettings?: () => Promise<boolean>;
  setKeepScreenOn?: (enabled: boolean) => Promise<boolean>;
  showFloatingTimer?: (
    endTimeMs: number,
    labelText: string,
    accentHex: string,
    bgHex: string,
    textHex: string,
    hideSeconds: boolean
  ) => Promise<boolean>;
  hideFloatingTimer?: () => Promise<boolean>;
}

const nativeLock: FocusLockNativeModule | undefined =
  Platform.OS === "android" ? NativeModules.FocusLockModule : undefined;

export function getFocusLockNativeModule(): FocusLockNativeModule | undefined {
  return nativeLock;
}

export async function lockPortraitOrientation(): Promise<void> {
  try {
    await ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.PORTRAIT_UP
    );
  } catch {
    // Ignore on unsupported devices
  }
}

export async function setFullscreenOrientation(
  landscape: boolean
): Promise<void> {
  try {
    await ScreenOrientation.lockAsync(
      landscape
        ? ScreenOrientation.OrientationLock.LANDSCAPE
        : ScreenOrientation.OrientationLock.PORTRAIT_UP
    );
  } catch {
    // Ignore on unsupported devices
  }
}

export async function setNativeKeepScreenOn(enabled: boolean): Promise<void> {
  try {
    await nativeLock?.setKeepScreenOn?.(enabled);
  } catch {
    // Ignore
  }
}

export async function showFloatingTimerOverlay(opts: {
  endTimeMs: number;
  label: string;
  accentHex: string;
  bgHex: string;
  textHex: string;
  hideSeconds: boolean;
}): Promise<boolean> {
  if (Platform.OS !== "android" || !nativeLock?.showFloatingTimer) {
    return false;
  }
  try {
    return await nativeLock.showFloatingTimer(
      opts.endTimeMs,
      opts.label,
      opts.accentHex,
      opts.bgHex,
      opts.textHex,
      opts.hideSeconds
    );
  } catch {
    return false;
  }
}

export async function hideFloatingTimerOverlay(): Promise<void> {
  if (Platform.OS !== "android" || !nativeLock?.hideFloatingTimer) {
    return;
  }
  try {
    await nativeLock.hideFloatingTimer();
  } catch {
    // Ignore
  }
}

/**
 * Enter true Android fullscreen focus:
 * 1. Keeps Portrait by default (user can toggle Landscape inside fullscreen)
 * 2. Hides Android Status Bar & Navigation Bar (Immersive Sticky)
 * 3. Silences notifications via Do Not Disturb (if user granted DND access)
 * 4. Starts Android Lock Task (Screen Pinning) when pinApp is true
 */
export async function enterFullscreenFocus(
  pinApp: boolean,
  landscape = false
): Promise<void> {
  await setFullscreenOrientation(landscape);

  try {
    await nativeLock?.enterImmersive();
  } catch {
    // Ignore
  }

  if (pinApp) {
    try {
      await nativeLock?.setDndEnabled?.(true);
    } catch {
      // Ignore if DND access not granted
    }
    try {
      await nativeLock?.startLockTask();
    } catch {
      // Ignore
    }
  }
}

/**
 * Exit fullscreen focus cleanly:
 * 1. Stops Android Lock Task (unpins app so user can switch apps again)
 * 2. Restores Do Not Disturb filter
 * 3. Restores system bars
 * 4. Locks back to Portrait
 */
export async function exitFullscreenFocus(): Promise<void> {
  try {
    await nativeLock?.stopLockTask();
  } catch {
    // Ignore
  }

  try {
    await nativeLock?.setDndEnabled?.(false);
  } catch {
    // Ignore
  }

  try {
    await nativeLock?.exitImmersive();
  } catch {
    // Ignore
  }

  await lockPortraitOrientation();
}
