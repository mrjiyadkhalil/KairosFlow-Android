import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { TimerMode } from "../types/kairos";

const TIMER_CHANNEL_ID = "kairosflow-timer";
const MILESTONE_CHANNEL_ID = "kairosflow-milestones";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function initializeNotifications(): Promise<boolean> {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(TIMER_CHANNEL_ID, {
        name: "Pomodoro Timer",
        description: "Alerts when a focus session or break finishes",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 350, 200, 350],
        lightColor: "#c9a26b",
        sound: "default",
        lockscreenVisibility:
          Notifications.AndroidNotificationVisibility.PUBLIC,
        enableVibrate: true,
      });

      await Notifications.setNotificationChannelAsync(MILESTONE_CHANNEL_ID, {
        name: "Goals & Streaks",
        description: "Daily goal completion and streak milestones",
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: "#7ea386",
        sound: "default",
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === "granted") return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  } catch (err) {
    console.warn("Notification init failed:", err);
    return false;
  }
}

export async function scheduleTimerCompletionNotification(
  endTimeMs: number,
  mode: TimerMode,
  subject?: string | null
): Promise<string | null> {
  try {
    const secondsFromNow = Math.max(1, Math.ceil((endTimeMs - Date.now()) / 1000));
    const isWork = mode === "work";
    const title = isWork
      ? "Focus Session Complete"
      : mode === "short"
        ? "Short Break Finished"
        : "Long Break Finished";
    const body = isWork
      ? subject
        ? `Great work on "${subject}"! Time for a well-earned break.`
        : "Great focus session! Time to take a break."
      : "Break is over. Ready to dive back into deep focus?";

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: "default",
        priority: Notifications.AndroidNotificationPriority.MAX,
        ...(Platform.OS === "android" ? { channelId: TIMER_CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + secondsFromNow * 1000),
      },
    });
    return id;
  } catch (err) {
    console.warn("Could not schedule timer notification:", err);
    return null;
  }
}

export async function cancelScheduledNotification(
  id: string | null | undefined
): Promise<void> {
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Ignore if already fired or cancelled
  }
}

export async function sendMilestoneNotification(
  title: string,
  body: string
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: "default",
        ...(Platform.OS === "android"
          ? { channelId: MILESTONE_CHANNEL_ID }
          : {}),
      },
      trigger: null,
    });
  } catch (err) {
    console.warn("Could not send milestone notification:", err);
  }
}
