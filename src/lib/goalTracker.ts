import type {
  AchievementProgress,
  DailyGoalProgress,
  DailyStatsMap,
  DayStats,
  SessionRecord,
  StreakSummary,
  TaskItem,
  WeeklyGoalSummary,
} from "../types/kairos";
import { getLocalDateString } from "./sessionData";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getDayMinutes(day: DayStats | number | undefined): number {
  if (typeof day === "number" && Number.isFinite(day)) return Math.max(0, day);
  if (!isRecord(day)) return 0;
  return Math.max(0, Number(day.minutes) || 0);
}

function getDaySessions(day: DayStats | number | undefined): number {
  if (!isRecord(day)) return 0;
  return Math.max(0, Number(day.sessions) || 0);
}

/**
 * Matches web mergeDailyStats 1:1.
 */
export function mergeDailyStats(
  localStats: DailyStatsMap = {},
  cloudStats: DailyStatsMap = {}
): DailyStatsMap {
  const merged: DailyStatsMap = { ...localStats };

  for (const [dateKey, cloudDay] of Object.entries(cloudStats)) {
    const localDay = merged[dateKey];
    if (localDay === undefined) {
      merged[dateKey] = cloudDay;
      continue;
    }

    const localTrees =
      isRecord(localDay) && Array.isArray(localDay.trees) ? localDay.trees : [];
    const cloudTrees =
      isRecord(cloudDay) && Array.isArray(cloudDay.trees) ? cloudDay.trees : [];
    const trees = [...localTrees];

    for (const cTree of cloudTrees) {
      const exists = trees.some(
        (lTree) =>
          (lTree?.id && cTree?.id && lTree.id === cTree.id) ||
          (lTree?.plantedAt && cTree?.plantedAt && lTree.plantedAt === cTree.plantedAt)
      );
      if (!exists) trees.push(cTree);
    }

    merged[dateKey] = {
      minutes: Math.max(getDayMinutes(localDay), getDayMinutes(cloudDay)),
      sessions: Math.max(getDaySessions(localDay), getDaySessions(cloudDay)),
      ...(trees.length > 0 ? { trees } : {}),
    };
  }

  return merged;
}

export function mergeTasks(
  localTasks: TaskItem[] = [],
  cloudTasks: TaskItem[] = []
): TaskItem[] {
  const merged = [...localTasks];
  for (const cTask of cloudTasks) {
    const idx = merged.findIndex((l) => l.id === cTask.id);
    if (idx === -1) {
      merged.push(cTask);
    } else {
      const lTask = merged[idx];
      merged[idx] = {
        ...lTask,
        ...cTask,
        completedPomodoros: Math.max(
          lTask.completedPomodoros || 0,
          cTask.completedPomodoros || 0
        ),
        completed: lTask.completed || cTask.completed,
        completedAt: lTask.completedAt || cTask.completedAt || null,
      };
    }
  }
  return merged;
}

/**
 * Saturday-to-Friday week start matching KairosFlow web analytics.
 */
export function getStartOfWeekDate(referenceDate = new Date()): Date {
  const target = new Date(referenceDate);
  const day = target.getDay(); // 0: Sun .. 6: Sat
  const diff = day === 6 ? 0 : -(day + 1);
  const saturday = new Date(target);
  saturday.setDate(target.getDate() + diff);
  saturday.setHours(0, 0, 0, 0);
  return saturday;
}

export function getMinutesForDate(
  sessions: SessionRecord[] = [],
  stats: DailyStatsMap = {},
  dateKey: string
): number {
  if (!dateKey) return 0;
  const statsMins = getDayMinutes(stats[dateKey]);

  let sessionMins = 0;
  for (const session of sessions) {
    const sessionDateStr = getLocalDateString(
      session.startedAt || session.endedAt || ""
    );
    if (sessionDateStr === dateKey) {
      if (
        session.status === "completed" ||
        session.status === "manual" ||
        session.status === "running" ||
        session.status === "paused"
      ) {
        const focusedSecs = Number(session.focusedSeconds) || 0;
        const durMins = Number(session.durationMinutes) || 0;
        sessionMins += focusedSecs > 0 ? focusedSecs / 60 : durMins;
      }
    }
  }

  return Math.max(statsMins, Math.round(sessionMins));
}

export function calculateDailyGoalProgress(
  sessions: SessionRecord[] = [],
  stats: DailyStatsMap = {},
  dailyTargetMinutes = 120,
  targetDate = new Date()
): DailyGoalProgress {
  const dateKey = getLocalDateString(targetDate);
  const targetMinutes = Math.max(1, Number(dailyTargetMinutes) || 120);
  const todayMinutes = getMinutesForDate(sessions, stats, dateKey);
  const progressPercent = Math.min(
    100,
    Math.round((todayMinutes / targetMinutes) * 100)
  );
  const remainingMinutes = Math.max(0, targetMinutes - todayMinutes);
  return {
    date: dateKey,
    targetMinutes,
    todayMinutes,
    progressPercent,
    remainingMinutes,
    isCompleted: todayMinutes >= targetMinutes,
  };
}

export function calculateStreaks(
  sessions: SessionRecord[] = [],
  stats: DailyStatsMap = {},
  referenceDate = new Date()
): StreakSummary {
  const activeDates = new Set<string>();

  for (const [dateKey, dayData] of Object.entries(stats)) {
    if (getDayMinutes(dayData) > 0 || getDaySessions(dayData) > 0) {
      activeDates.add(dateKey);
    }
  }

  for (const session of sessions) {
    const dateKey = getLocalDateString(session.startedAt || session.endedAt || "");
    if (!dateKey) continue;
    const isQualified = ["completed", "manual", "running", "paused"].includes(
      session.status
    );
    if (isQualified && (session.focusedSeconds > 0 || session.durationMinutes > 0)) {
      activeDates.add(dateKey);
    }
  }

  const todayStr = getLocalDateString(referenceDate);
  const yesterday = new Date(referenceDate);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getLocalDateString(yesterday);

  const isActiveToday = activeDates.has(todayStr);
  let currentStreak = 0;
  const streakDates: string[] = [];

  const startOffset = isActiveToday
    ? 0
    : activeDates.has(yesterdayStr)
      ? 1
      : null;

  if (startOffset !== null) {
    let offset = startOffset;
    while (true) {
      const checkDate = new Date(referenceDate);
      checkDate.setDate(checkDate.getDate() - offset);
      const checkStr = getLocalDateString(checkDate);
      if (activeDates.has(checkStr)) {
        currentStreak += 1;
        streakDates.push(checkStr);
        offset += 1;
      } else {
        break;
      }
    }
  }

  const sortedDates = Array.from(activeDates)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();

  let longestStreak = 0;
  let runningStreak = 0;
  let previousDate: Date | null = null;

  for (const dateStr of sortedDates) {
    const [year, month, day] = dateStr.split("-").map(Number);
    const currentDate = new Date(year, month - 1, day);
    if (!previousDate) {
      runningStreak = 1;
    } else {
      const diffDays = Math.round(
        (currentDate.getTime() - previousDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      runningStreak = diffDays === 1 ? runningStreak + 1 : 1;
    }
    if (runningStreak > longestStreak) longestStreak = runningStreak;
    previousDate = currentDate;
  }

  longestStreak = Math.max(longestStreak, currentStreak);
  return { currentStreak, longestStreak, isActiveToday, streakDates };
}

export function calculateWeeklyGoalSummary(
  sessions: SessionRecord[] = [],
  stats: DailyStatsMap = {},
  dailyTargetMinutes = 120,
  referenceDate = new Date()
): WeeklyGoalSummary {
  const target = Math.max(1, Number(dailyTargetMinutes) || 120);
  const saturday = getStartOfWeekDate(referenceDate);
  const todayStr = getLocalDateString(referenceDate);
  const dayLabels = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

  const dailyBreakdown = [];
  let totalWeeklyMinutes = 0;
  let daysActive = 0;
  let daysGoalMet = 0;

  for (let i = 0; i < 7; i++) {
    const d = new Date(saturday);
    d.setDate(saturday.getDate() + i);
    const dateStr = getLocalDateString(d);
    const minutes = getMinutesForDate(sessions, stats, dateStr);
    const goalMet = minutes >= target;
    if (minutes > 0) daysActive += 1;
    if (goalMet) daysGoalMet += 1;
    totalWeeklyMinutes += minutes;

    dailyBreakdown.push({
      date: dateStr,
      dayLabel: dayLabels[i],
      minutes,
      targetMinutes: target,
      goalMet,
      isToday: dateStr === todayStr,
    });
  }

  const weeklyTargetMinutes = target * 7;
  const weeklyProgressPercent = Math.min(
    100,
    Math.round((totalWeeklyMinutes / weeklyTargetMinutes) * 100)
  );

  return {
    weeklyTargetMinutes,
    totalWeeklyMinutes,
    weeklyProgressPercent,
    daysActive,
    daysGoalMet,
    dailyBreakdown,
  };
}

export const ACHIEVEMENT_DEFINITIONS = [
  { id: "first_session", title: "First Focus", description: "Complete your first focus session", icon: "award", category: "sessions", targetValue: 1 },
  { id: "first_goal", title: "Goal Getter", description: "Reach your daily focus goal", icon: "target", category: "goals", targetValue: 1 },
  { id: "streak_3", title: "Streak Starter", description: "Maintain a 3-day focus streak", icon: "flame", category: "streaks", targetValue: 3 },
  { id: "streak_7", title: "Weekly Warrior", description: "Maintain a 7-day focus streak", icon: "zap", category: "streaks", targetValue: 7 },
  { id: "streak_14", title: "Focus Legend", description: "Maintain a 14-day focus streak", icon: "crown", category: "streaks", targetValue: 14 },
  { id: "deep_diver", title: "Deep Diver", description: "Complete a single session of 45+ minutes", icon: "clock", category: "sessions", targetValue: 45 },
  { id: "marathoner", title: "Focus Marathoner", description: "Complete a single session of 60+ minutes", icon: "clock", category: "sessions", targetValue: 60 },
  { id: "hours_10", title: "Time Investor", description: "Accumulate 10 total hours of focus", icon: "trophy", category: "time", targetValue: 600 },
  { id: "hours_50", title: "Focus Centurion", description: "Accumulate 50 total hours of focus", icon: "trophy", category: "time", targetValue: 3000 },
  { id: "early_bird", title: "Early Bird", description: "Complete a focus session before 9:00 AM", icon: "sun", category: "special", targetValue: 1 },
  { id: "night_owl", title: "Night Owl", description: "Complete a focus session after 8:00 PM", icon: "moon", category: "special", targetValue: 1 },
  { id: "sessions_25", title: "Flow Master", description: "Complete 25 total focus sessions", icon: "award", category: "sessions", targetValue: 25 },
  { id: "task_crusher", title: "Task Crusher", description: "Complete 5 different tasks", icon: "check", category: "tasks", targetValue: 5 },
] as const;

export function calculateAchievements({
  sessions = [],
  stats = {},
  tasks = [],
  dailyTargetMinutes = 120,
}: {
  sessions?: SessionRecord[];
  stats?: DailyStatsMap;
  tasks?: TaskItem[];
  dailyTargetMinutes?: number;
}): AchievementProgress[] {
  const streaks = calculateStreaks(sessions, stats);
  const dailyGoal = calculateDailyGoalProgress(sessions, stats, dailyTargetMinutes);

  let completedSessionsCount = 0;
  let totalFocusMinutes = 0;
  let maxSingleSessionMinutes = 0;
  let hasEarlyBird = false;
  let hasNightOwl = false;

  for (const s of sessions) {
    const isCompleted = s.status === "completed" || s.status === "manual";
    const durMins = s.durationMinutes || s.focusedSeconds / 60;
    if (isCompleted || s.focusedSeconds > 0) {
      totalFocusMinutes += durMins;
      if (durMins > maxSingleSessionMinutes) maxSingleSessionMinutes = durMins;
    }
    if (isCompleted) {
      completedSessionsCount += 1;
      if (s.startedAt) {
        const hour = new Date(s.startedAt).getHours();
        if (hour < 9) hasEarlyBird = true;
        if (hour >= 20) hasNightOwl = true;
      }
    }
  }

  let statsTotal = 0;
  let statsGoalMetCount = 0;
  for (const dayData of Object.values(stats)) {
    const mins = getDayMinutes(dayData);
    statsTotal += mins;
    if (mins >= dailyTargetMinutes) statsGoalMetCount += 1;
  }
  totalFocusMinutes = Math.max(totalFocusMinutes, statsTotal);

  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const longestStreak = streaks.longestStreak;
  const isGoalMetAnytime = statsGoalMetCount > 0 || dailyGoal.isCompleted;

  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    let currentValue = 0;
    let unlocked = false;

    switch (def.id) {
      case "first_session":
        currentValue = completedSessionsCount;
        unlocked = completedSessionsCount >= 1;
        break;
      case "first_goal":
        currentValue = isGoalMetAnytime ? 1 : 0;
        unlocked = isGoalMetAnytime;
        break;
      case "streak_3":
        currentValue = longestStreak;
        unlocked = longestStreak >= 3;
        break;
      case "streak_7":
        currentValue = longestStreak;
        unlocked = longestStreak >= 7;
        break;
      case "streak_14":
        currentValue = longestStreak;
        unlocked = longestStreak >= 14;
        break;
      case "deep_diver":
        currentValue = Math.round(maxSingleSessionMinutes);
        unlocked = maxSingleSessionMinutes >= 45;
        break;
      case "marathoner":
        currentValue = Math.round(maxSingleSessionMinutes);
        unlocked = maxSingleSessionMinutes >= 60;
        break;
      case "hours_10":
        currentValue = Math.round(totalFocusMinutes);
        unlocked = totalFocusMinutes >= 600;
        break;
      case "hours_50":
        currentValue = Math.round(totalFocusMinutes);
        unlocked = totalFocusMinutes >= 3000;
        break;
      case "early_bird":
        currentValue = hasEarlyBird ? 1 : 0;
        unlocked = hasEarlyBird;
        break;
      case "night_owl":
        currentValue = hasNightOwl ? 1 : 0;
        unlocked = hasNightOwl;
        break;
      case "sessions_25":
        currentValue = completedSessionsCount;
        unlocked = completedSessionsCount >= 25;
        break;
      case "task_crusher":
        currentValue = completedTasksCount;
        unlocked = completedTasksCount >= 5;
        break;
    }

    const progress =
      def.targetValue > 0
        ? Math.min(100, Math.round((currentValue / def.targetValue) * 100))
        : unlocked
          ? 100
          : 0;

    return { ...def, unlocked, progress, currentValue };
  });
}
