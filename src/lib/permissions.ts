import { Linking, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { getFocusLockNativeModule } from "./focusLock";
import { initializeNotifications } from "./notifications";

export type PermissionId =
  | "notifications"
  | "exactAlarms"
  | "batteryOptimization"
  | "alwaysOnTop"
  | "dndAccess";

export type PermissionState = "granted" | "denied" | "unavailable";

export interface PermissionItemStatus {
  id: PermissionId;
  title: string;
  description: string;
  featureUnlocked: string;
  required: boolean;
  status: PermissionState;
  canAskAgain?: boolean;
}

export interface PermissionsSnapshot {
  items: PermissionItemStatus[];
  grantedCount: number;
  totalCount: number;
  missingCoreCount: number;
}

const PERMISSIONS_PROMPT_SEEN_KEY = "Pomodoro_permissions_prompt_seen_v1";

export async function hasSeenPermissionsPrompt(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(PERMISSIONS_PROMPT_SEEN_KEY)) === "1";
  } catch {
    return false;
  }
}

export async function markPermissionsPromptSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(PERMISSIONS_PROMPT_SEEN_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

export async function getPermissionsSnapshot(): Promise<PermissionsSnapshot> {
  const nativeLock = getFocusLockNativeModule();
  const isAndroid = Platform.OS === "android";

  let notifStatus: PermissionState = "denied";
  let notifCanAskAgain = true;
  try {
    const perms = await Notifications.getPermissionsAsync();
    notifStatus = perms.status === "granted" ? "granted" : "denied";
    notifCanAskAgain = perms.canAskAgain ?? true;
  } catch {
    notifStatus = "unavailable";
  }

  let exactAlarmStatus: PermissionState = "granted";
  if (isAndroid) {
    if (nativeLock?.canScheduleExactAlarms) {
      try {
        const ok = await nativeLock.canScheduleExactAlarms();
        exactAlarmStatus = ok ? "granted" : "denied";
      } catch {
        exactAlarmStatus = "unavailable";
      }
    } else {
      exactAlarmStatus = "unavailable";
    }
  }

  let batteryStatus: PermissionState = "granted";
  if (isAndroid) {
    if (nativeLock?.isIgnoringBatteryOptimizations) {
      try {
        const ok = await nativeLock.isIgnoringBatteryOptimizations();
        batteryStatus = ok ? "granted" : "denied";
      } catch {
        batteryStatus = "unavailable";
      }
    } else {
      batteryStatus = "unavailable";
    }
  }

  let overlayStatus: PermissionState = "granted";
  if (isAndroid) {
    if (nativeLock?.canDrawOverlays) {
      try {
        const ok = await nativeLock.canDrawOverlays();
        overlayStatus = ok ? "granted" : "denied";
      } catch {
        overlayStatus = "unavailable";
      }
    } else {
      overlayStatus = "unavailable";
    }
  }

  let dndStatus: PermissionState = "granted";
  if (isAndroid) {
    if (nativeLock?.hasDndAccess) {
      try {
        const ok = await nativeLock.hasDndAccess();
        dndStatus = ok ? "granted" : "denied";
      } catch {
        dndStatus = "unavailable";
      }
    } else {
      dndStatus = "unavailable";
    }
  }

  const items: PermissionItemStatus[] = [
    {
      id: "notifications",
      title: "Notifications",
      description:
        "Show alerts when a focus session, break, or daily goal finishes.",
      featureUnlocked: "Unlocks Timer Alerts & Goal Milestones",
      required: true,
      status: notifStatus,
      canAskAgain: notifCanAskAgain,
    },
    ...(isAndroid
      ? ([
          {
            id: "exactAlarms" as const,
            title: "Alarms & Reminders",
            description:
              "Fire exact session completion alerts even when your screen is locked.",
            featureUnlocked: "Unlocks Exact Lockscreen Timer Alerts",
            required: true,
            status: exactAlarmStatus,
          },
          {
            id: "batteryOptimization" as const,
            title: "Unrestricted Background",
            description:
              "Prevent Android battery saver from pausing or delaying your focus timer.",
            featureUnlocked: "Unlocks Reliable Background Focus",
            required: true,
            status: batteryStatus,
          },
          {
            id: "alwaysOnTop" as const,
            title: "Always on Top",
            description:
              "Display a draggable floating focus timer over other apps when you switch away.",
            featureUnlocked: "Unlocks Always-on-Top Floating Timer",
            required: true,
            status: overlayStatus,
          },
          {
            id: "dndAccess" as const,
            title: "Do Not Disturb Access",
            description:
              "Automatically silence incoming distractions during Fullscreen Focus Mode.",
            featureUnlocked: "Unlocks Auto-Silence in Strict Focus",
            required: false,
            status: dndStatus,
          },
        ] as PermissionItemStatus[])
      : []),
  ];

  const grantedCount = items.filter((item) => item.status === "granted").length;
  const missingCoreCount = items.filter(
    (item) => item.required && item.status === "denied"
  ).length;

  return {
    items,
    grantedCount,
    totalCount: items.length,
    missingCoreCount,
  };
}

export async function requestAppPermission(
  id: PermissionId
): Promise<boolean> {
  const nativeLock = getFocusLockNativeModule();

  if (id === "notifications") {
    try {
      const current = await Notifications.getPermissionsAsync();
      if (current.status === "granted") return true;
      if (current.canAskAgain === false) {
        await Linking.openSettings();
        return false;
      }
      const granted = await initializeNotifications();
      if (!granted) {
        const after = await Notifications.getPermissionsAsync();
        if (after.canAskAgain === false) {
          await Linking.openSettings();
        }
      }
      return granted;
    } catch {
      return false;
    }
  }

  if (id === "exactAlarms") {
    if (nativeLock?.openExactAlarmSettings) {
      return nativeLock.openExactAlarmSettings();
    }
    await Linking.openSettings();
    return false;
  }

  if (id === "batteryOptimization") {
    if (nativeLock?.requestIgnoreBatteryOptimizations) {
      return nativeLock.requestIgnoreBatteryOptimizations();
    }
    await Linking.openSettings();
    return false;
  }

  if (id === "alwaysOnTop") {
    if (nativeLock?.openOverlaySettings) {
      return nativeLock.openOverlaySettings();
    }
    await Linking.openSettings();
    return false;
  }

  if (id === "dndAccess") {
    if (nativeLock?.openDndSettings) {
      return nativeLock.openDndSettings();
    }
    await Linking.openSettings();
    return false;
  }

  return false;
}

export async function openAppSystemSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // Ignore
  }
}

export async function openScreenPinningSettings(): Promise<void> {
  const nativeLock = getFocusLockNativeModule();
  if (nativeLock?.openSecuritySettings) {
    const ok = await nativeLock.openSecuritySettings();
    if (ok) return;
  }
  await openAppSystemSettings();
}
