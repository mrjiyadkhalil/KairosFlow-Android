import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, BackHandler, type AppStateStatus } from "react-native";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import {
  enterFullscreenFocus,
  exitFullscreenFocus,
  hideFloatingTimerOverlay,
  lockPortraitOrientation,
  setNativeKeepScreenOn,
  showFloatingTimerOverlay,
} from "../lib/focusLock";
import {
  DEFAULT_SETTINGS,
  type AchievementProgress,
  type AwayEvent,
  type DailyGoalProgress,
  type DailyStatsMap,
  type EmergencyPause,
  type PersistedTimerState,
  type SessionIntention,
  type SessionRecord,
  type Settings,
  type StreakSummary,
  type TaskItem,
  type TimerMode,
  type TimerStatus,
  type WeeklyGoalSummary,
} from "../types/kairos";
import {
  createEventId,
  createSessionId,
  createSessionRecord,
  getLocalDateString,
  mergeSessionHistories,
  sortSessionsDescending,
} from "../lib/sessionData";
import {
  calculateAchievements,
  calculateDailyGoalProgress,
  calculateStreaks,
  calculateWeeklyGoalSummary,
  mergeDailyStats,
  mergeTasks,
} from "../lib/goalTracker";
import {
  loadAchievements,
  loadActiveTaskId,
  loadIntention,
  loadSessions,
  loadSettings,
  loadStats,
  loadTasks,
  loadTimerState,
  saveAchievements,
  saveActiveTaskId,
  saveIntention,
  saveSessions,
  saveSettings,
  saveStats,
  saveTasks,
  saveTimerState,
} from "../lib/storage";
import {
  cancelScheduledNotification,
  initializeNotifications,
  scheduleTimerCompletionNotification,
  sendMilestoneNotification,
} from "../lib/notifications";
import {
  pauseAmbientSound,
  playAmbientSound,
  setAmbientVolume,
  stopAmbientSound,
  triggerCompletionFeedback,
  triggerStartHaptic,
  triggerTapHaptic,
} from "../lib/sound";
import {
  fetchCloudUserData,
  isFirebaseConfigured,
  pushCloudUserData,
} from "../lib/firebase";
import { resolvePalette, type PaletteTokens } from "../constants/kairos";
import type { AwayReason } from "../types/kairos";

export interface SyncUserIdentity {
  id: string;
  displayName: string;
  email?: string;
  photoURL: string;
}

export interface PendingAwayPrompt {
  eventId: string;
  durationSeconds: number;
}

export interface HonestStatsSummary {
  purityPercent: number | null;
  totalAwaySeconds: number;
  necessarySeconds: number;
  unnecessarySeconds: number;
  distractionCount: number;
}

export interface SubjectBreakdownItem {
  subject: string;
  minutes: number;
  sessions: number;
  percent: number;
}

interface KairosContextValue {
  hydrated: boolean;
  settings: Settings;
  palette: PaletteTokens;
  stats: DailyStatsMap;
  sessions: SessionRecord[];
  tasks: TaskItem[];
  activeTaskId: string | null;
  intention: SessionIntention;
  unlockedAchievementIds: string[];
  // Timer state
  timerMode: TimerMode;
  timerStatus: TimerStatus;
  timeLeft: number;
  totalSeconds: number;
  endTime: number | null;
  ambientPlaying: boolean;
  isStrictLocked: boolean;
  emergencyPausesRemaining: number;
  zenMode: boolean;
  setZenMode: (val: boolean) => void;
  zenLandscape: boolean;
  toggleZenLandscape: () => void;
  strictEndModalOpen: boolean;
  setStrictEndModalOpen: (val: boolean) => void;
  strictPauseModalOpen: boolean;
  setStrictPauseModalOpen: (val: boolean) => void;
  pendingAwayPrompt: PendingAwayPrompt | null;
  resolveAwayPrompt: (reason: AwayReason) => void;
  // Derived analytics
  dailyGoal: DailyGoalProgress;
  streaks: StreakSummary;
  weeklySummary: WeeklyGoalSummary;
  achievements: AchievementProgress[];
  honestStats: HonestStatsSummary;
  subjectBreakdown: SubjectBreakdownItem[];
  // Sync state
  syncStatus: "offline" | "idle" | "syncing" | "synced" | "error";
  lastSyncedAt: string | null;
  // Timer actions
  startTimer: () => Promise<void>;
  pauseTimer: (reason?: string, force?: boolean) => Promise<void>;
  resetTimer: (force?: boolean) => Promise<void>;
  skipTimer: () => Promise<void>;
  switchMode: (mode: TimerMode) => Promise<void>;
  applyPreset: (work: number, shortBreak: number, longBreak: number) => void;
  toggleAmbient: () => Promise<void>;
  // Data actions
  updateSettings: (patch: Partial<Settings>) => void;
  updateIntention: (patch: Partial<SessionIntention>) => void;
  addTask: (title: string, estimatedPomodoros?: number, category?: string) => void;
  toggleTaskComplete: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  setActiveTask: (taskId: string | null) => void;
  addManualLog: (dateKey: string, minutes: number, note?: string) => void;
  deleteSession: (sessionId: string) => void;
  triggerCloudSync: () => Promise<void>;
}

const KairosContext = createContext<KairosContextValue | null>(null);

function getDurationForMode(mode: TimerMode, s: Settings): number {
  if (mode === "short") return Math.max(1, s.shortDuration) * 60;
  if (mode === "long") return Math.max(1, s.longDuration) * 60;
  return Math.max(1, s.workDuration) * 60;
}

export function KairosProvider({
  children,
  syncUser,
}: {
  children: React.ReactNode;
  syncUser: SyncUserIdentity | null;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<DailyStatsMap>({});
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [intention, setIntention] = useState<SessionIntention>({
    subject: "",
    chapter: "",
    taskId: null,
    allowTabLeave: false,
  });
  const [unlockedAchievementIds, setUnlockedAchievementIds] = useState<string[]>([]);

  // Timer state
  const [timerMode, setTimerMode] = useState<TimerMode>("work");
  const [timerStatus, setTimerStatus] = useState<TimerStatus>("idle");
  const [totalSeconds, setTotalSeconds] = useState(DEFAULT_SETTINGS.workDuration * 60);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_SETTINGS.workDuration * 60);
  const [endTime, setEndTime] = useState<number | null>(null);
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [zenLandscape, setZenLandscape] = useState(false);
  const [strictEndModalOpen, setStrictEndModalOpen] = useState(false);
  const [strictPauseModalOpen, setStrictPauseModalOpen] = useState(false);
  const [pendingAwayPrompt, setPendingAwayPrompt] =
    useState<PendingAwayPrompt | null>(null);
  const [emergencyPausesUsed, setEmergencyPausesUsed] = useState(0);

  // Sync status
  const [syncStatus, setSyncStatus] = useState<
    "offline" | "idle" | "syncing" | "synced" | "error"
  >(isFirebaseConfigured ? "idle" : "offline");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Refs for accurate deadline/background handling without stale closures
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const activeTaskIdRef = useRef(activeTaskId);
  activeTaskIdRef.current = activeTaskId;
  const intentionRef = useRef(intention);
  intentionRef.current = intention;
  const achievementsRef = useRef(unlockedAchievementIds);
  achievementsRef.current = unlockedAchievementIds;
  const syncUserRef = useRef(syncUser);
  syncUserRef.current = syncUser;

  const timerMetaRef = useRef<{
    mode: TimerMode;
    status: TimerStatus;
    totalSeconds: number;
    timeLeft: number;
    endTime: number | null;
    activeSessionId: string | null;
    activeSessionStartedAt: string | null;
    focusedSecondsAccumulated: number;
    scheduledNotificationId: string | null;
    awayStartedAt: number | null;
    awayEvents: AwayEvent[];
    emergencyPauses: EmergencyPause[];
    completedPomodorosInCycle: number;
  }>({
    mode: "work",
    status: "idle",
    totalSeconds: DEFAULT_SETTINGS.workDuration * 60,
    timeLeft: DEFAULT_SETTINGS.workDuration * 60,
    endTime: null,
    activeSessionId: null,
    activeSessionStartedAt: null,
    focusedSecondsAccumulated: 0,
    scheduledNotificationId: null,
    awayStartedAt: null,
    awayEvents: [],
    emergencyPauses: [],
    completedPomodorosInCycle: 0,
  });

  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialSyncedUserIdRef = useRef<string | null>(null);

  const persistTimer = useCallback(() => {
    const m = timerMetaRef.current;
    const payload: PersistedTimerState = {
      timerMode: m.mode,
      timerStatus: m.status,
      totalSeconds: m.totalSeconds,
      timeLeft: m.timeLeft,
      endTime: m.endTime,
      activeSessionId: m.activeSessionId,
      activeSessionStartedAt: m.activeSessionStartedAt,
      focusedSecondsAccumulated: m.focusedSecondsAccumulated,
      lastTickAt: Date.now(),
      scheduledNotificationId: m.scheduledNotificationId,
      subject: intentionRef.current.subject || null,
      chapter: intentionRef.current.chapter || null,
      intentionTaskId: intentionRef.current.taskId || activeTaskIdRef.current,
      awayStartedAt: m.awayStartedAt,
      awayEvents: m.awayEvents,
      emergencyPauses: m.emergencyPauses,
    };
    void saveTimerState(payload);
  }, []);

  // Debounced Firestore sync (2s, matching web)
  const queueCloudSync = useCallback(() => {
    const user = syncUserRef.current;
    if (!user || !isFirebaseConfigured) return;

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      setSyncStatus("syncing");
      const ok = await pushCloudUserData(user.id, {
        settings: settingsRef.current,
        stats: statsRef.current,
        sessions: sessionsRef.current,
        tasks: tasksRef.current,
        activeTaskId: activeTaskIdRef.current,
        achievements: achievementsRef.current,
        displayName: user.displayName,
        photoURL: user.photoURL,
      });
      if (ok) {
        setSyncStatus("synced");
        setLastSyncedAt(new Date().toISOString());
      } else {
        setSyncStatus("error");
      }
    }, 2000);
  }, []);

  // Complete a focus session or break cleanly (works both foreground & after background wake)
  const finalizeTimerCompletion = useCallback(
    async (completedAtMs: number) => {
      const m = timerMetaRef.current;
      const finishedMode = m.mode;
      const s = settingsRef.current;

      await cancelScheduledNotification(m.scheduledNotificationId);
      m.scheduledNotificationId = null;

      triggerCompletionFeedback(s.enableSound);

      if (finishedMode === "work") {
        const focusedSeconds = Math.max(
          m.focusedSecondsAccumulated,
          m.totalSeconds
        );
        const durationMinutes = Math.max(1, Math.round(focusedSeconds / 60));
        const endedAtIso = new Date(completedAtMs).toISOString();
        const startedAtIso =
          m.activeSessionStartedAt ||
          new Date(completedAtMs - focusedSeconds * 1000).toISOString();

        const linkedTaskId =
          intentionRef.current.taskId || activeTaskIdRef.current;
        const linkedTask = tasksRef.current.find((t) => t.id === linkedTaskId);

        const record = createSessionRecord({
          id: m.activeSessionId || createSessionId(),
          startedAt: startedAtIso,
          endedAt: endedAtIso,
          durationMinutes,
          focusedSeconds,
          status: "completed",
          taskId: linkedTask?.id || null,
          taskTitle: linkedTask?.title || null,
          category: linkedTask?.category || "General",
          source: "android",
          subject: intentionRef.current.subject || null,
          chapter: intentionRef.current.chapter || null,
          plannedDurationMinutes: Math.round(m.totalSeconds / 60),
          strictMode: s.strictMode,
          allowTabLeave: intentionRef.current.allowTabLeave,
          emergencyPausesUsed: m.emergencyPauses.length,
          emergencyPauses: m.emergencyPauses,
          awayEvents: m.awayEvents,
        });

        const nextSessions = sortSessionsDescending([
          record,
          ...sessionsRef.current.filter((item) => item.id !== record.id),
        ]);
        sessionsRef.current = nextSessions;
        setSessions(nextSessions);
        void saveSessions(nextSessions);

        // Update daily stats
        const dateKey = getLocalDateString(completedAtMs);
        const prevDay = statsRef.current[dateKey];
        const prevMins =
          typeof prevDay === "number" ? prevDay : prevDay?.minutes || 0;
        const prevSess =
          typeof prevDay === "object" && prevDay ? prevDay.sessions || 0 : 0;
        const prevTrees =
          typeof prevDay === "object" && prevDay && Array.isArray(prevDay.trees)
            ? prevDay.trees
            : [];

        const nextStats: DailyStatsMap = {
          ...statsRef.current,
          [dateKey]: {
            minutes: prevMins + durationMinutes,
            sessions: prevSess + 1,
            trees: [
              ...prevTrees,
              {
                id: createEventId("tree"),
                type: s.selectedTreeType || "oak",
                plantedAt: endedAtIso,
                duration: durationMinutes,
              },
            ],
          },
        };
        statsRef.current = nextStats;
        setStats(nextStats);
        void saveStats(nextStats);

        // Increment linked task completedPomodoros
        if (linkedTask) {
          const nextTasks = tasksRef.current.map((t) =>
            t.id === linkedTask.id
              ? { ...t, completedPomodoros: (t.completedPomodoros || 0) + 1 }
              : t
          );
          tasksRef.current = nextTasks;
          setTasks(nextTasks);
          void saveTasks(nextTasks);
        }

        // Evaluate achievements & daily goal milestone
        const prevGoalMet = prevMins >= s.dailyGoalMinutes;
        const nowGoalMet = prevMins + durationMinutes >= s.dailyGoalMinutes;
        if (!prevGoalMet && nowGoalMet && s.notificationsEnabled && s.notifyOnDailyGoal) {
          void sendMilestoneNotification(
            "Daily Focus Goal Reached",
            `You've hit ${prevMins + durationMinutes} minutes of focus today.`
          );
        }

        const evalAchievements = calculateAchievements({
          sessions: nextSessions,
          stats: nextStats,
          tasks: tasksRef.current,
          dailyTargetMinutes: s.dailyGoalMinutes,
        });
        const newlyUnlocked = evalAchievements
          .filter((a) => a.unlocked)
          .map((a) => a.id);
        const mergedIds = Array.from(
          new Set([...achievementsRef.current, ...newlyUnlocked])
        );
        if (mergedIds.length !== achievementsRef.current.length) {
          achievementsRef.current = mergedIds;
          setUnlockedAchievementIds(mergedIds);
          void saveAchievements(mergedIds);
        }

        queueCloudSync();

        // Advance cycle to short or long break
        m.completedPomodorosInCycle += 1;
        const nextMode: TimerMode =
          m.completedPomodorosInCycle % 4 === 0 ? "long" : "short";
        const nextDuration = getDurationForMode(nextMode, s);

        m.mode = nextMode;
        m.totalSeconds = nextDuration;
        m.activeSessionId = null;
        m.activeSessionStartedAt = null;
        m.focusedSecondsAccumulated = 0;
        m.awayEvents = [];
        m.emergencyPauses = [];
        m.awayStartedAt = null;

        if (s.autoStartBreaks) {
          const newEnd = Date.now() + nextDuration * 1000;
          m.status = "running";
          m.timeLeft = nextDuration;
          m.endTime = newEnd;
          if (s.notificationsEnabled && s.notifyOnBreakComplete) {
            m.scheduledNotificationId =
              await scheduleTimerCompletionNotification(newEnd, nextMode);
          }
        } else {
          m.status = "idle";
          m.timeLeft = nextDuration;
          m.endTime = null;
          if (s.musicAutoPause) {
            pauseAmbientSound();
            setAmbientPlaying(false);
          }
        }
      } else {
        // Finished a break -> return to work mode
        const nextDuration = getDurationForMode("work", s);
        m.mode = "work";
        m.totalSeconds = nextDuration;
        m.activeSessionId = null;
        m.activeSessionStartedAt = null;
        m.focusedSecondsAccumulated = 0;
        m.awayEvents = [];
        m.emergencyPauses = [];
        m.awayStartedAt = null;

        if (s.autoStartWork) {
          const newEnd = Date.now() + nextDuration * 1000;
          m.status = "running";
          m.timeLeft = nextDuration;
          m.endTime = newEnd;
          m.activeSessionId = createSessionId();
          m.activeSessionStartedAt = new Date().toISOString();
          if (s.notificationsEnabled && s.notifyOnFocusComplete) {
            m.scheduledNotificationId =
              await scheduleTimerCompletionNotification(
                newEnd,
                "work",
                intentionRef.current.subject
              );
          }
        } else {
          m.status = "idle";
          m.timeLeft = nextDuration;
          m.endTime = null;
        }
      }

      setTimerMode(m.mode);
      setTimerStatus(m.status);
      setTotalSeconds(m.totalSeconds);
      setTimeLeft(m.timeLeft);
      setEndTime(m.endTime);
      if (m.status !== "running") {
        setZenMode(false);
        setZenLandscape(false);
        void exitFullscreenFocus();
        void hideFloatingTimerOverlay();
      }
      persistTimer();
    },
    [persistTimer, queueCloudSync]
  );

  // Hydrate offline storage + restore deadline timer on app launch
  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      await initializeNotifications();

      const [
        savedSettings,
        savedStats,
        savedSessions,
        savedTasks,
        savedActiveTaskId,
        savedIntention,
        savedAchievements,
        savedTimer,
      ] = await Promise.all([
        loadSettings(),
        loadStats(),
        loadSessions(),
        loadTasks(),
        loadActiveTaskId(),
        loadIntention(),
        loadAchievements(),
        loadTimerState(),
      ]);

      if (!mounted) return;

      settingsRef.current = savedSettings;
      statsRef.current = savedStats;
      sessionsRef.current = savedSessions;
      tasksRef.current = savedTasks;
      activeTaskIdRef.current = savedActiveTaskId;
      intentionRef.current = savedIntention;
      achievementsRef.current = savedAchievements;

      setSettings(savedSettings);
      setStats(savedStats);
      setSessions(savedSessions);
      setTasks(savedTasks);
      setActiveTaskId(savedActiveTaskId);
      setIntention(savedIntention);
      setUnlockedAchievementIds(savedAchievements);

      if (savedTimer) {
        const m = timerMetaRef.current;
        m.mode = savedTimer.timerMode || "work";
        m.totalSeconds =
          savedTimer.totalSeconds || getDurationForMode(m.mode, savedSettings);
        m.activeSessionId = savedTimer.activeSessionId;
        m.activeSessionStartedAt = savedTimer.activeSessionStartedAt;
        m.focusedSecondsAccumulated = savedTimer.focusedSecondsAccumulated || 0;
        m.scheduledNotificationId = savedTimer.scheduledNotificationId;
        m.awayEvents = savedTimer.awayEvents || [];
        m.emergencyPauses = savedTimer.emergencyPauses || [];
        m.awayStartedAt = savedTimer.awayStartedAt || null;

        if (savedTimer.timerStatus === "running" && savedTimer.endTime) {
          const remaining = Math.ceil((savedTimer.endTime - Date.now()) / 1000);
          if (remaining <= 0) {
            // Timer completed while app was closed!
            m.status = "running";
            m.endTime = savedTimer.endTime;
            m.timeLeft = 0;
            await finalizeTimerCompletion(savedTimer.endTime);
          } else {
            m.status = "running";
            m.endTime = savedTimer.endTime;
            m.timeLeft = remaining;
            setTimerMode(m.mode);
            setTimerStatus("running");
            setTotalSeconds(m.totalSeconds);
            setTimeLeft(remaining);
            setEndTime(savedTimer.endTime);
          }
        } else {
          m.status = savedTimer.timerStatus === "paused" ? "paused" : "idle";
          m.timeLeft =
            m.status === "paused"
              ? Math.max(1, savedTimer.timeLeft)
              : getDurationForMode(m.mode, savedSettings);
          m.endTime = null;
          setTimerMode(m.mode);
          setTimerStatus(m.status);
          setTotalSeconds(m.totalSeconds);
          setTimeLeft(m.timeLeft);
          setEndTime(null);
        }
      } else {
        const workSecs = getDurationForMode("work", savedSettings);
        timerMetaRef.current.totalSeconds = workSecs;
        timerMetaRef.current.timeLeft = workSecs;
        setTotalSeconds(workSecs);
        setTimeLeft(workSecs);
      }

      setHydrated(true);
    };

    void hydrate();
    return () => {
      mounted = false;
    };
  }, [finalizeTimerCompletion]);

  // Accurate deadline ticker (computes remaining from Date.now() vs endTime, zero drift!)
  useEffect(() => {
    if (timerStatus !== "running" || !endTime) return;

    const tick = () => {
      const m = timerMetaRef.current;
      if (m.status !== "running" || !m.endTime) return;
      const remaining = Math.ceil((m.endTime - Date.now()) / 1000);
      if (remaining <= 0) {
        setTimeLeft(0);
        void finalizeTimerCompletion(m.endTime);
      } else {
        m.timeLeft = remaining;
        setTimeLeft(remaining);
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [timerStatus, endTime, finalizeTimerCompletion]);

  // Ensure normal app starts in Portrait
  useEffect(() => {
    void lockPortraitOrientation();
  }, []);

  // True Fullscreen (Portrait by default; user can toggle Landscape) + Android Screen Pinning
  useEffect(() => {
    if (zenMode) {
      const shouldPin = timerStatus === "running" && timerMode === "work";
      void enterFullscreenFocus(shouldPin, zenLandscape);
    } else {
      setZenLandscape(false);
      void exitFullscreenFocus();
    }
  }, [zenMode, zenLandscape, timerStatus, timerMode]);

  const toggleZenLandscape = useCallback(() => {
    triggerTapHaptic();
    setZenLandscape((prev) => !prev);
  }, []);

  // Block Android hardware Back button while locked in Fullscreen Focus
  useEffect(() => {
    if (!zenMode) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (timerStatus === "running" && timerMode === "work") {
        if (settingsRef.current.strictMode) {
          setStrictPauseModalOpen(true);
        }
        return true;
      }
      setZenMode(false);
      return true;
    });
    return () => sub.remove();
  }, [zenMode, timerStatus, timerMode]);

  // Keep screen awake when running if enabled in settings
  useEffect(() => {
    const tag = "kairosflow-timer";
    if (timerStatus === "running" && settings.keepAwake) {
      activateKeepAwakeAsync(tag).catch(() => {});
      void setNativeKeepScreenOn(true);
    } else {
      deactivateKeepAwake(tag).catch(() => {});
      void setNativeKeepScreenOn(false);
    }
    return () => {
      deactivateKeepAwake(tag).catch(() => {});
      void setNativeKeepScreenOn(false);
    };
  }, [timerStatus, settings.keepAwake]);

  // AppState listener: resync deadline on foreground return & handle optional auto-pause
  useEffect(() => {
    const handleAppStateChange = async (nextState: AppStateStatus) => {
      const m = timerMetaRef.current;
      const s = settingsRef.current;

      if (nextState === "background" || nextState === "inactive") {
        if (m.status === "running") {
          if (
            m.mode === "work" &&
            s.tabLeaveBehavior === "auto-pause" &&
            !intentionRef.current.allowTabLeave &&
            m.endTime
          ) {
            // Auto-pause and record away start
            const remaining = Math.max(1, Math.ceil((m.endTime - Date.now()) / 1000));
            const elapsedThisRun = Math.max(0, m.timeLeft - remaining);
            m.focusedSecondsAccumulated += elapsedThisRun;
            m.status = "paused";
            m.timeLeft = remaining;
            m.endTime = null;
            m.awayStartedAt = Date.now();
            await cancelScheduledNotification(m.scheduledNotificationId);
            m.scheduledNotificationId = null;
            setTimerStatus("paused");
            setTimeLeft(remaining);
            setEndTime(null);
            void hideFloatingTimerOverlay();
            persistTimer();
          } else {
            if (s.alwaysOnTop && m.endTime) {
              const activePalette = resolvePalette(s.colorPalette, s.theme);
              const modeLabel =
                m.mode === "short"
                  ? "Short Break"
                  : m.mode === "long"
                    ? "Long Break"
                    : "Focus";
              void showFloatingTimerOverlay({
                endTimeMs: m.endTime,
                label: modeLabel,
                accentHex: activePalette.accent,
                bgHex: activePalette.panel,
                textHex: activePalette.text,
                hideSeconds: s.hideSeconds,
              });
            }
            persistTimer();
          }
        }
      } else if (nextState === "active") {
        void hideFloatingTimerOverlay();
        if (m.awayStartedAt) {
          const durationSec = Math.max(
            1,
            Math.round((Date.now() - m.awayStartedAt) / 1000)
          );
          const awayId = createEventId("away");
          m.awayEvents = [
            ...m.awayEvents,
            {
              id: awayId,
              startedAt: new Date(m.awayStartedAt).toISOString(),
              endedAt: new Date().toISOString(),
              durationSeconds: durationSec,
              reason: "unclassified",
              note: "App backgrounded",
            },
          ];
          m.awayStartedAt = null;
          if (durationSec >= 5) {
            setPendingAwayPrompt({ eventId: awayId, durationSeconds: durationSec });
          }
          persistTimer();
        }

        if (m.status === "running" && m.endTime) {
          const remaining = Math.ceil((m.endTime - Date.now()) / 1000);
          if (remaining <= 0) {
            await finalizeTimerCompletion(m.endTime);
          } else {
            m.timeLeft = remaining;
            setTimeLeft(remaining);
          }
        }
      }
    };

    const sub = AppState.addEventListener("change", (state) => {
      void handleAppStateChange(state);
    });
    return () => sub.remove();
  }, [finalizeTimerCompletion, persistTimer]);

  // Initial Cloud Sync when Clerk user signs in
  const triggerCloudSync = useCallback(async () => {
    const user = syncUserRef.current;
    if (!user || !isFirebaseConfigured) {
      setSyncStatus("offline");
      return;
    }

    setSyncStatus("syncing");
    const cloud = await fetchCloudUserData(user.id);
    if (cloud === null) {
      setSyncStatus("error");
      return;
    }

    const mergedSettings: Settings = {
      ...DEFAULT_SETTINGS,
      ...settingsRef.current,
      ...(cloud.settings || {}),
    };
    const mergedStats = mergeDailyStats(statsRef.current, cloud.stats || {});
    const mergedSessions = mergeSessionHistories(
      sessionsRef.current,
      cloud.sessions || []
    );
    const mergedTasks = mergeTasks(tasksRef.current, cloud.tasks || []);
    const mergedActiveTaskId = cloud.activeTaskId ?? activeTaskIdRef.current;
    const mergedAchievements = Array.from(
      new Set([...achievementsRef.current, ...(cloud.achievements || [])])
    );

    settingsRef.current = mergedSettings;
    statsRef.current = mergedStats;
    sessionsRef.current = mergedSessions;
    tasksRef.current = mergedTasks;
    activeTaskIdRef.current = mergedActiveTaskId;
    achievementsRef.current = mergedAchievements;

    setSettings(mergedSettings);
    setStats(mergedStats);
    setSessions(mergedSessions);
    setTasks(mergedTasks);
    setActiveTaskId(mergedActiveTaskId);
    setUnlockedAchievementIds(mergedAchievements);

    if (timerMetaRef.current.status === "idle") {
      const nextSecs = getDurationForMode(timerMetaRef.current.mode, mergedSettings);
      timerMetaRef.current.totalSeconds = nextSecs;
      timerMetaRef.current.timeLeft = nextSecs;
      setTotalSeconds(nextSecs);
      setTimeLeft(nextSecs);
    }

    await Promise.all([
      saveSettings(mergedSettings),
      saveStats(mergedStats),
      saveSessions(mergedSessions),
      saveTasks(mergedTasks),
      saveActiveTaskId(mergedActiveTaskId),
      saveAchievements(mergedAchievements),
    ]);

    const pushed = await pushCloudUserData(user.id, {
      settings: mergedSettings,
      stats: mergedStats,
      sessions: mergedSessions,
      tasks: mergedTasks,
      activeTaskId: mergedActiveTaskId,
      achievements: mergedAchievements,
      displayName: user.displayName,
      photoURL: user.photoURL,
    });

    if (pushed) {
      setSyncStatus("synced");
      setLastSyncedAt(new Date().toISOString());
    } else {
      setSyncStatus("error");
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (syncUser && initialSyncedUserIdRef.current !== syncUser.id) {
      initialSyncedUserIdRef.current = syncUser.id;
      void triggerCloudSync();
    } else if (!syncUser) {
      initialSyncedUserIdRef.current = null;
      setSyncStatus(isFirebaseConfigured ? "idle" : "offline");
    }
  }, [hydrated, syncUser, triggerCloudSync]);

  // --- Timer Controls ---
  const startTimer = useCallback(async () => {
    const m = timerMetaRef.current;
    const s = settingsRef.current;
    if (m.status === "running") return;

    triggerStartHaptic();

    const durationToRun =
      m.status === "paused" && m.timeLeft > 0
        ? m.timeLeft
        : getDurationForMode(m.mode, s);

    if (m.status === "idle") {
      m.totalSeconds = durationToRun;
      m.activeSessionId = m.mode === "work" ? createSessionId() : null;
      m.activeSessionStartedAt = new Date().toISOString();
      m.focusedSecondsAccumulated = 0;
      m.awayEvents = [];
      m.emergencyPauses = [];
      setEmergencyPausesUsed(0);
    }

    const deadline = Date.now() + durationToRun * 1000;
    m.status = "running";
    m.timeLeft = durationToRun;
    m.endTime = deadline;

    await cancelScheduledNotification(m.scheduledNotificationId);
    const shouldNotify =
      s.notificationsEnabled &&
      ((m.mode === "work" && s.notifyOnFocusComplete) ||
        (m.mode !== "work" && s.notifyOnBreakComplete));

    if (shouldNotify) {
      m.scheduledNotificationId = await scheduleTimerCompletionNotification(
        deadline,
        m.mode,
        intentionRef.current.subject
      );
    }

    if (m.mode === "work" && s.musicAutoPlay && s.offlineSoundId !== "none") {
      void playAmbientSound(s.offlineSoundId, s.musicVolume);
      setAmbientPlaying(true);
    }

    setTotalSeconds(m.totalSeconds);
    setTimeLeft(m.timeLeft);
    setEndTime(deadline);
    setTimerStatus("running");
    if (m.mode === "work" && s.autoZenMode) {
      setZenMode(true);
    }
    persistTimer();
  }, [persistTimer]);

  const pauseTimer = useCallback(
    async (reason?: string, force = false) => {
      const m = timerMetaRef.current;
      const s = settingsRef.current;
      if (m.status !== "running" || !m.endTime) return;

      // Require explicit permission modal when pausing in Strict Mode
      if (m.mode === "work" && s.strictMode && !force) {
        setStrictPauseModalOpen(true);
        return;
      }

      triggerTapHaptic();
      const remaining = Math.max(1, Math.ceil((m.endTime - Date.now()) / 1000));
      const elapsed = Math.max(0, m.totalSeconds - remaining);
      m.focusedSecondsAccumulated = Math.max(m.focusedSecondsAccumulated, elapsed);
      m.status = "paused";
      m.timeLeft = remaining;
      m.endTime = null;

      if (m.mode === "work" && s.strictMode) {
        if (m.emergencyPauses.length >= Math.max(0, s.strictEmergencyPauses)) {
          return;
        }
        m.emergencyPauses = [
          ...m.emergencyPauses,
          {
            id: createEventId("pause"),
            at: new Date().toISOString(),
            reason: reason || "Emergency pause",
          },
        ];
        setEmergencyPausesUsed(m.emergencyPauses.length);
      }

      await cancelScheduledNotification(m.scheduledNotificationId);
      m.scheduledNotificationId = null;

      if (s.musicAutoPause && ambientPlaying) {
        pauseAmbientSound();
        setAmbientPlaying(false);
      }

      setTimerStatus("paused");
      setTimeLeft(remaining);
      setEndTime(null);
      setZenMode(false);
      setZenLandscape(false);
      void exitFullscreenFocus();
      void hideFloatingTimerOverlay();
      persistTimer();
    },
    [ambientPlaying, persistTimer]
  );

  const resetTimer = useCallback(async (force = false) => {
    const m = timerMetaRef.current;
    const s = settingsRef.current;
    if (
      !force &&
      s.strictMode &&
      m.mode === "work" &&
      (m.status === "running" || m.status === "paused")
    ) {
      setStrictEndModalOpen(true);
      return;
    }
    triggerTapHaptic();

    await cancelScheduledNotification(m.scheduledNotificationId);
    m.scheduledNotificationId = null;

    // Record abandoned session if user focused >= 60s in work mode
    if (
      m.mode === "work" &&
      (m.status === "running" || m.status === "paused")
    ) {
      const currentRemaining =
        m.status === "running" && m.endTime
          ? Math.max(0, Math.ceil((m.endTime - Date.now()) / 1000))
          : m.timeLeft;
      const focused = Math.max(0, m.totalSeconds - currentRemaining);
      if (focused >= 60) {
        const record = createSessionRecord({
          id: m.activeSessionId || createSessionId(),
          startedAt: m.activeSessionStartedAt || new Date().toISOString(),
          endedAt: new Date().toISOString(),
          durationMinutes: Math.round(focused / 60),
          focusedSeconds: focused,
          status: "abandoned",
          source: "android",
          subject: intentionRef.current.subject || null,
          chapter: intentionRef.current.chapter || null,
          plannedDurationMinutes: Math.round(m.totalSeconds / 60),
          strictMode: s.strictMode,
          allowTabLeave: intentionRef.current.allowTabLeave,
          emergencyPausesUsed: m.emergencyPauses.length,
          emergencyPauses: m.emergencyPauses,
          awayEvents: m.awayEvents,
        });
        const nextSessions = sortSessionsDescending([record, ...sessionsRef.current]);
        sessionsRef.current = nextSessions;
        setSessions(nextSessions);
        void saveSessions(nextSessions);
        queueCloudSync();
      }
    }

    const freshDuration = getDurationForMode(m.mode, s);
    m.status = "idle";
    m.totalSeconds = freshDuration;
    m.timeLeft = freshDuration;
    m.endTime = null;
    m.activeSessionId = null;
    m.activeSessionStartedAt = null;
    m.focusedSecondsAccumulated = 0;
    m.awayEvents = [];
    m.emergencyPauses = [];
    m.awayStartedAt = null;

    if (ambientPlaying) {
      pauseAmbientSound();
      setAmbientPlaying(false);
    }

    setTimerStatus("idle");
    setTotalSeconds(freshDuration);
    setTimeLeft(freshDuration);
    setEndTime(null);
    setEmergencyPausesUsed(0);
    setZenMode(false);
    setZenLandscape(false);
    void hideFloatingTimerOverlay();
    persistTimer();
  }, [ambientPlaying, persistTimer, queueCloudSync]);

  const switchMode = useCallback(
    async (mode: TimerMode) => {
      const m = timerMetaRef.current;
      const s = settingsRef.current;
      if (
        s.strictMode &&
        m.mode === "work" &&
        (m.status === "running" || m.status === "paused")
      ) {
        setStrictEndModalOpen(true);
        return;
      }
      triggerTapHaptic();

      await cancelScheduledNotification(m.scheduledNotificationId);
      m.scheduledNotificationId = null;

      const freshDuration = getDurationForMode(mode, s);
      m.mode = mode;
      m.status = "idle";
      m.totalSeconds = freshDuration;
      m.timeLeft = freshDuration;
      m.endTime = null;
      m.activeSessionId = null;
      m.activeSessionStartedAt = null;
      m.focusedSecondsAccumulated = 0;
      m.awayEvents = [];
      m.emergencyPauses = [];
      m.awayStartedAt = null;

      setTimerMode(mode);
      setTimerStatus("idle");
      setTotalSeconds(freshDuration);
      setTimeLeft(freshDuration);
      setEndTime(null);
      persistTimer();
    },
    [persistTimer]
  );

  const skipTimer = useCallback(async () => {
    const m = timerMetaRef.current;
    const nextMode: TimerMode = m.mode === "work" ? "short" : "work";
    await switchMode(nextMode);
  }, [switchMode]);

  const toggleAmbient = useCallback(async () => {
    const s = settingsRef.current;
    triggerTapHaptic();
    if (ambientPlaying) {
      pauseAmbientSound();
      setAmbientPlaying(false);
    } else {
      const soundId = s.offlineSoundId === "none" ? "rain" : s.offlineSoundId;
      if (s.offlineSoundId === "none") {
        const next = { ...s, offlineSoundId: soundId };
        settingsRef.current = next;
        setSettings(next);
        void saveSettings(next);
      }
      await playAmbientSound(soundId, s.musicVolume);
      setAmbientPlaying(true);
    }
  }, [ambientPlaying]);

  // --- Data Mutations ---
  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const next: Settings = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);
      void saveSettings(next);

      if (patch.musicVolume !== undefined) {
        setAmbientVolume(patch.musicVolume);
      }
      if (patch.offlineSoundId !== undefined) {
        if (patch.offlineSoundId === "none") {
          stopAmbientSound();
          setAmbientPlaying(false);
        } else if (ambientPlaying) {
          void playAmbientSound(patch.offlineSoundId, next.musicVolume);
        }
      }

      if (
        timerMetaRef.current.status === "idle" &&
        (patch.workDuration !== undefined ||
          patch.shortDuration !== undefined ||
          patch.longDuration !== undefined)
      ) {
        const newSecs = getDurationForMode(timerMetaRef.current.mode, next);
        timerMetaRef.current.totalSeconds = newSecs;
        timerMetaRef.current.timeLeft = newSecs;
        setTotalSeconds(newSecs);
        setTimeLeft(newSecs);
        persistTimer();
      }

      queueCloudSync();
    },
    [ambientPlaying, persistTimer, queueCloudSync]
  );

  const updateIntention = useCallback(
    (patch: Partial<SessionIntention>) => {
      const next = { ...intentionRef.current, ...patch };
      intentionRef.current = next;
      setIntention(next);
      void saveIntention(next);
    },
    []
  );

  const addTask = useCallback(
    (title: string, estimatedPomodoros = 2, category = "Study") => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const newTask: TaskItem = {
        id: createEventId("task"),
        title: trimmed,
        category,
        estimatedPomodoros: Math.max(1, estimatedPomodoros),
        completedPomodoros: 0,
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      };
      const next = [newTask, ...tasksRef.current];
      tasksRef.current = next;
      setTasks(next);
      void saveTasks(next);
      queueCloudSync();
    },
    [queueCloudSync]
  );

  const toggleTaskComplete = useCallback(
    (taskId: string) => {
      triggerTapHaptic();
      const next = tasksRef.current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : null,
            }
          : t
      );
      tasksRef.current = next;
      setTasks(next);
      void saveTasks(next);
      queueCloudSync();
    },
    [queueCloudSync]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      const next = tasksRef.current.filter((t) => t.id !== taskId);
      tasksRef.current = next;
      setTasks(next);
      void saveTasks(next);
      if (activeTaskIdRef.current === taskId) {
        activeTaskIdRef.current = null;
        setActiveTaskId(null);
        void saveActiveTaskId(null);
      }
      queueCloudSync();
    },
    [queueCloudSync]
  );

  const setActiveTask = useCallback(
    (taskId: string | null) => {
      triggerTapHaptic();
      activeTaskIdRef.current = taskId;
      setActiveTaskId(taskId);
      void saveActiveTaskId(taskId);
      updateIntention({ taskId });
      queueCloudSync();
    },
    [queueCloudSync, updateIntention]
  );

  const addManualLog = useCallback(
    (dateKey: string, minutes: number, note?: string) => {
      const cleanMinutes = Math.max(1, Math.round(minutes));
      const prevDay = statsRef.current[dateKey];
      const prevMins =
        typeof prevDay === "number" ? prevDay : prevDay?.minutes || 0;
      const prevSess =
        typeof prevDay === "object" && prevDay ? prevDay.sessions || 0 : 0;

      const nextStats: DailyStatsMap = {
        ...statsRef.current,
        [dateKey]: {
          ...(typeof prevDay === "object" && prevDay ? prevDay : {}),
          minutes: prevMins + cleanMinutes,
          sessions: prevSess + 1,
        },
      };
      statsRef.current = nextStats;
      setStats(nextStats);
      void saveStats(nextStats);

      const noonDate = new Date(`${dateKey}T12:00:00`);
      const startedAt = Number.isNaN(noonDate.getTime())
        ? new Date().toISOString()
        : noonDate.toISOString();

      const record = createSessionRecord({
        startedAt,
        endedAt: startedAt,
        durationMinutes: cleanMinutes,
        focusedSeconds: cleanMinutes * 60,
        status: "manual",
        subject: note?.trim() || "Manual Focus Log",
        source: "android",
      });
      const nextSessions = sortSessionsDescending([record, ...sessionsRef.current]);
      sessionsRef.current = nextSessions;
      setSessions(nextSessions);
      void saveSessions(nextSessions);
      queueCloudSync();
    },
    [queueCloudSync]
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      const nextSessions = sessionsRef.current.filter((s) => s.id !== sessionId);
      sessionsRef.current = nextSessions;
      setSessions(nextSessions);
      void saveSessions(nextSessions);
      queueCloudSync();
    },
    [queueCloudSync]
  );

  const resolveAwayPrompt = useCallback(
    (reason: AwayReason) => {
      if (!pendingAwayPrompt) return;
      const m = timerMetaRef.current;
      m.awayEvents = m.awayEvents.map((evt) =>
        evt.id === pendingAwayPrompt.eventId ? { ...evt, reason } : evt
      );
      setPendingAwayPrompt(null);
      persistTimer();
    },
    [pendingAwayPrompt, persistTimer]
  );

  const applyPreset = useCallback(
    (work: number, shortBreak: number, longBreak: number) => {
      updateSettings({
        workDuration: work,
        shortDuration: shortBreak,
        longDuration: longBreak,
      });
    },
    [updateSettings]
  );

  const palette = useMemo(
    () => resolvePalette(settings.colorPalette, settings.theme),
    [settings.colorPalette, settings.theme]
  );

  const isStrictLocked =
    settings.strictMode &&
    timerMode === "work" &&
    (timerStatus === "running" || timerStatus === "paused");

  const emergencyPausesRemaining = Math.max(
    0,
    (settings.strictEmergencyPauses || 0) - emergencyPausesUsed
  );

  const honestStats = useMemo<HonestStatsSummary>(() => {
    let totalFocusedSeconds = 0;
    let totalAwaySeconds = 0;
    let necessarySeconds = 0;
    let unnecessarySeconds = 0;
    let distractionCount = 0;

    for (const s of sessions) {
      totalFocusedSeconds += s.focusedSeconds || 0;
      for (const ev of s.awayEvents || []) {
        distractionCount += 1;
        totalAwaySeconds += ev.durationSeconds || 0;
        if (ev.reason === "necessary") necessarySeconds += ev.durationSeconds || 0;
        else if (ev.reason === "unnecessary") unnecessarySeconds += ev.durationSeconds || 0;
      }
    }

    const total = totalFocusedSeconds + totalAwaySeconds;
    const purityPercent =
      total > 0 ? Math.round((totalFocusedSeconds / total) * 1000) / 10 : null;

    return {
      purityPercent,
      totalAwaySeconds,
      necessarySeconds,
      unnecessarySeconds,
      distractionCount,
    };
  }, [sessions]);

  const subjectBreakdown = useMemo<SubjectBreakdownItem[]>(() => {
    const map = new Map<string, { minutes: number; sessions: number }>();
    let grandTotal = 0;

    for (const s of sessions) {
      if (s.status !== "completed" && s.status !== "manual") continue;
      const key =
        (s.subject || s.taskTitle || s.category || "General").trim() ||
        "General";
      const mins = Math.max(
        0,
        s.durationMinutes || Math.round((s.focusedSeconds || 0) / 60)
      );
      if (mins <= 0) continue;
      const prev = map.get(key) || { minutes: 0, sessions: 0 };
      map.set(key, { minutes: prev.minutes + mins, sessions: prev.sessions + 1 });
      grandTotal += mins;
    }

    if (grandTotal <= 0) return [];

    return Array.from(map.entries())
      .map(([subject, info]) => ({
        subject,
        minutes: info.minutes,
        sessions: info.sessions,
        percent: Math.round((info.minutes / grandTotal) * 100),
      }))
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 6);
  }, [sessions]);

  // Derived analytics
  const dailyGoal = useMemo(
    () =>
      calculateDailyGoalProgress(sessions, stats, settings.dailyGoalMinutes),
    [sessions, stats, settings.dailyGoalMinutes]
  );
  const streaks = useMemo(
    () => calculateStreaks(sessions, stats),
    [sessions, stats]
  );
  const weeklySummary = useMemo(
    () =>
      calculateWeeklyGoalSummary(sessions, stats, settings.dailyGoalMinutes),
    [sessions, stats, settings.dailyGoalMinutes]
  );
  const achievements = useMemo(
    () =>
      calculateAchievements({
        sessions,
        stats,
        tasks,
        dailyTargetMinutes: settings.dailyGoalMinutes,
      }),
    [sessions, stats, tasks, settings.dailyGoalMinutes]
  );

  const value: KairosContextValue = {
    hydrated,
    settings,
    palette,
    stats,
    sessions,
    tasks,
    activeTaskId,
    intention,
    unlockedAchievementIds,
    timerMode,
    timerStatus,
    timeLeft,
    totalSeconds,
    endTime,
    ambientPlaying,
    isStrictLocked,
    emergencyPausesRemaining,
    zenMode,
    setZenMode,
    zenLandscape,
    toggleZenLandscape,
    strictEndModalOpen,
    setStrictEndModalOpen,
    strictPauseModalOpen,
    setStrictPauseModalOpen,
    pendingAwayPrompt,
    resolveAwayPrompt,
    dailyGoal,
    streaks,
    weeklySummary,
    achievements,
    honestStats,
    subjectBreakdown,
    syncStatus,
    lastSyncedAt,
    startTimer,
    pauseTimer,
    resetTimer,
    skipTimer,
    switchMode,
    applyPreset,
    toggleAmbient,
    updateSettings,
    updateIntention,
    addTask,
    toggleTaskComplete,
    deleteTask,
    setActiveTask,
    addManualLog,
    deleteSession,
    triggerCloudSync,
  };

  return (
    <KairosContext.Provider value={value}>{children}</KairosContext.Provider>
  );
}

export function useKairos(): KairosContextValue {
  const ctx = useContext(KairosContext);
  if (!ctx) throw new Error("useKairos must be used inside KairosProvider");
  return ctx;
}
