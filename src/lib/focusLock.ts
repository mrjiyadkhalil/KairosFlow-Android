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
}

const nativeLock: FocusLockNativeModule | undefined =
  Platform.OS === "android" ? NativeModules.FocusLockModule : undefined;

export function getFocusLockNativeModule(): FocusLockNativeModule | undefined {
  return nativeLock;
}

/**
 * Enter true Android fullscreen focus:
 * 1. Locks screen to Landscape
 * 2. Hides Android Status Bar & Navigation Bar (Immersive Sticky)
 * 3. Silences notifications via Do Not Disturb (if user granted DND access)
 * 4. Starts Android Lock Task (Screen Pinning) when pinApp is true so user cannot switch apps
 */
export async function enterFullscreenFocus(pinApp: boolean): Promise<void> {
  try {
    await ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.LANDSCAPE
    );
  } catch {
    // Ignore on unsupported devices
  }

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

  try {
    await ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.PORTRAIT_UP
    );
  } catch {
    // Ignore
  }
}
