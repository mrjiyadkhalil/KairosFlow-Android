export type TimerMode = "work" | "short" | "long";
export type TimerStatus = "idle" | "running" | "paused";
export type TreeTypeId = "oak" | "sakura" | "pine" | "maple" | "bonsai";
export type ColorPaletteId =
  | "amber"
  | "sage"
  | "nordic"
  | "lavender"
  | "espresso"
  | "mono"
  | "warm-amber"
  | "forest-sage"
  | "nordic-blue"
  | "soft-lavender"
  | "monochrome-ink";
export type SessionStatus =
  | "completed"
  | "skipped"
  | "abandoned"
  | "manual"
  | "running"
  | "paused";

export type AwayReason = "necessary" | "unnecessary" | "unclassified";

export interface AwayEvent {
  id: string;
  startedAt: string | null;
  endedAt: string | null;
  durationSeconds: number;
  reason: AwayReason;
  note: string | null;
}

export interface EmergencyPause {
  id: string;
  at: string;
  reason: string | null;
}

export interface SessionRecord {
  id: string;
  startedAt: string | null;
  endedAt: string | null;
  durationMinutes: number;
  focusedSeconds: number;
  status: SessionStatus;
  taskId: string | null;
  taskTitle: string | null;
  category: string;
  source: string;
  subject: string | null;
  chapter: string | null;
  plannedDurationMinutes: number | null;
  strictMode: boolean;
  allowTabLeave: boolean;
  emergencyPausesUsed: number;
  emergencyPauses: EmergencyPause[];
  awayEvents: AwayEvent[];
}

export interface TreeRecord {
  id?: string;
  type?: string;
  plantedAt?: string;
  duration?: number;
}

export interface DayStats {
  minutes: number;
  sessions: number;
  trees?: TreeRecord[];
}

export type DailyStatsMap = Record<string, DayStats | number>;

export interface TaskItem {
  id: string;
  title: string;
  category?: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  completed: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface SessionIntention {
  subject: string;
  chapter: string;
  taskId: string | null;
  allowTabLeave: boolean;
}

export interface Settings {
  workDuration: number;
  shortDuration: number;
  longDuration: number;
  dailyGoalMinutes: number;
  autoStartBreaks: boolean;
  autoStartWork: boolean;
  enableSound: boolean;
  theme: "dark" | "light";
  colorPalette: ColorPaletteId;
  selectedTreeType: TreeTypeId;
  musicAutoPlay: boolean;
  musicAutoPause: boolean;
  musicVolume: number;
  offlineSoundId: "none" | "rain" | "brown" | "forest" | "cafe";
  notificationChime: "bell" | "chime" | "none";
  notificationsEnabled: boolean;
  notifyOnFocusComplete: boolean;
  notifyOnBreakComplete: boolean;
  notifyOnDailyGoal: boolean;
  notifyOnStreakMilestone: boolean;
  strictMode: boolean;
  strictEmergencyPauses: number;
  tabLeaveBehavior: "auto-pause" | "keep-running";
  autoZenMode: boolean;
  hideSeconds: boolean;
  keepAwake: boolean;
  alwaysOnTop: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  workDuration: 25,
  shortDuration: 5,
  longDuration: 15,
  dailyGoalMinutes: 120,
  autoStartBreaks: false,
  autoStartWork: false,
  enableSound: true,
  theme: "dark",
  colorPalette: "warm-amber",
  selectedTreeType: "oak",
  musicAutoPlay: false,
  musicAutoPause: true,
  musicVolume: 50,
  offlineSoundId: "none",
  notificationChime: "bell",
  notificationsEnabled: true,
  notifyOnFocusComplete: true,
  notifyOnBreakComplete: true,
  notifyOnDailyGoal: true,
  notifyOnStreakMilestone: true,
  strictMode: false,
  strictEmergencyPauses: 2,
  tabLeaveBehavior: "keep-running",
  autoZenMode: true,
  hideSeconds: false,
  keepAwake: true,
  alwaysOnTop: true,
};

/**
 * Persisted deadline-based timer state so the timer stays 100% accurate
 * across Android app backgrounding, screen lock, or process kill.
 */
export interface PersistedTimerState {
  timerMode: TimerMode;
  timerStatus: TimerStatus;
  totalSeconds: number;
  /** Remaining seconds when paused or idle */
  timeLeft: number;
  /** Unix ms timestamp when the current running timer will hit 0 */
  endTime: number | null;
  /** Active focus session metadata */
  activeSessionId: string | null;
  activeSessionStartedAt: string | null;
  focusedSecondsAccumulated: number;
  lastTickAt: number;
  scheduledNotificationId: string | null;
  subject: string | null;
  chapter: string | null;
  intentionTaskId: string | null;
  awayStartedAt: number | null;
  awayEvents: AwayEvent[];
  emergencyPauses: EmergencyPause[];
}

export interface DailyGoalProgress {
  date: string;
  targetMinutes: number;
  todayMinutes: number;
  progressPercent: number;
  remainingMinutes: number;
  isCompleted: boolean;
}

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  isActiveToday: boolean;
  streakDates: string[];
}

export interface WeeklyDayBreakdown {
  date: string;
  dayLabel: string;
  minutes: number;
  targetMinutes: number;
  goalMet: boolean;
  isToday: boolean;
}

export interface WeeklyGoalSummary {
  weeklyTargetMinutes: number;
  totalWeeklyMinutes: number;
  weeklyProgressPercent: number;
  daysActive: number;
  daysGoalMet: number;
  dailyBreakdown: WeeklyDayBreakdown[];
}

export interface AchievementProgress {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  targetValue: number;
  unlocked: boolean;
  progress: number;
  currentValue: number;
}
