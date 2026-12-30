import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_SETTINGS,
  type DailyStatsMap,
  type PersistedTimerState,
  type SessionIntention,
  type SessionRecord,
  type Settings,
  type TaskItem,
} from "../types/kairos";
import { normalizeSessionRecord } from "./sessionData";

export const STORAGE_KEYS = {
  settings: "Pomodoro_settings",
  stats: "Pomodoro_stats",
  sessions: "Pomodoro_sessions",
  tasks: "Pomodoro_tasks",
  activeTaskId: "Pomodoro_activeTaskId",
  achievements: "Pomodoro_achievements",
  intention: "Pomodoro_intention",
  timerState: "Pomodoro_timer_state",
} as const;

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Storage write failed for ${key}:`, err);
  }
}

export async function loadSettings(): Promise<Settings> {
  const saved = await readJson<Partial<Settings>>(STORAGE_KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await writeJson(STORAGE_KEYS.settings, settings);
}

export async function loadStats(): Promise<DailyStatsMap> {
  return readJson<DailyStatsMap>(STORAGE_KEYS.stats, {});
}

export async function saveStats(stats: DailyStatsMap): Promise<void> {
  await writeJson(STORAGE_KEYS.stats, stats);
}

export async function loadSessions(): Promise<SessionRecord[]> {
  const raw = await readJson<unknown[]>(STORAGE_KEYS.sessions, []);
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => normalizeSessionRecord(item));
}

export async function saveSessions(sessions: SessionRecord[]): Promise<void> {
  await writeJson(STORAGE_KEYS.sessions, sessions);
}

export async function loadTasks(): Promise<TaskItem[]> {
  const raw = await readJson<TaskItem[]>(STORAGE_KEYS.tasks, []);
  return Array.isArray(raw) ? raw : [];
}

export async function saveTasks(tasks: TaskItem[]): Promise<void> {
  await writeJson(STORAGE_KEYS.tasks, tasks);
}

export async function loadActiveTaskId(): Promise<string | null> {
  try {
    return (await AsyncStorage.getItem(STORAGE_KEYS.activeTaskId)) || null;
  } catch {
    return null;
  }
}

export async function saveActiveTaskId(taskId: string | null): Promise<void> {
  try {
    if (taskId) {
      await AsyncStorage.setItem(STORAGE_KEYS.activeTaskId, taskId);
    } else {
      await AsyncStorage.removeItem(STORAGE_KEYS.activeTaskId);
    }
  } catch (err) {
    console.warn("Failed to persist activeTaskId:", err);
  }
}

export async function loadIntention(): Promise<SessionIntention> {
  return readJson<SessionIntention>(STORAGE_KEYS.intention, {
    subject: "",
    chapter: "",
    taskId: null,
    allowTabLeave: false,
  });
}

export async function saveIntention(intention: SessionIntention): Promise<void> {
  await writeJson(STORAGE_KEYS.intention, intention);
}

export async function loadTimerState(): Promise<PersistedTimerState | null> {
  return readJson<PersistedTimerState | null>(STORAGE_KEYS.timerState, null);
}

export async function saveTimerState(state: PersistedTimerState): Promise<void> {
  await writeJson(STORAGE_KEYS.timerState, state);
}

export async function loadAchievements(): Promise<string[]> {
  const raw = await readJson<string[]>(STORAGE_KEYS.achievements, []);
  return Array.isArray(raw) ? raw : [];
}

export async function saveAchievements(ids: string[]): Promise<void> {
  await writeJson(STORAGE_KEYS.achievements, ids);
}
