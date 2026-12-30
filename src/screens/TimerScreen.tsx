import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useKairos } from "../context/KairosContext";
import { COLORS, getModePalette } from "../theme/colors";
import { AMBIENT_PRESETS } from "../lib/sound";
import type { TimerMode } from "../types/kairos";

const RING_SIZE = 264;
const STROKE_WIDTH = 9;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatTime(seconds: number, hideSeconds: boolean): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (hideSeconds && safe >= 60) {
    return `${mins}m`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatClockTime(timestampMs: number): string {
  const d = new Date(timestampMs);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

const MODES: { id: TimerMode; label: string }[] = [
  { id: "work", label: "Focus" },
  { id: "short", label: "Short Break" },
  { id: "long", label: "Long Break" },
];

export function TimerScreen() {
  const {
    settings,
    timerMode,
    timerStatus,
    timeLeft,
    totalSeconds,
    endTime,
    intention,
    tasks,
    activeTaskId,
    dailyGoal,
    streaks,
    ambientPlaying,
    startTimer,
    pauseTimer,
    resetTimer,
    skipTimer,
    switchMode,
    toggleAmbient,
    updateIntention,
    updateSettings,
  } = useKairos();

  const [intentionExpanded, setIntentionExpanded] = useState(false);

  const palette = getModePalette(timerMode);
  const progress =
    totalSeconds > 0
      ? Math.max(0, Math.min(1, (totalSeconds - timeLeft) / totalSeconds))
      : 0;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);

  const activeTask = tasks.find((t) => t.id === (intention.taskId || activeTaskId));

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Status Strip: Daily Goal + Streak */}
      <View style={styles.topStrip}>
        <View style={styles.goalPill}>
          <Text style={styles.goalPillText}>
            Today:{" "}
            <Text style={{ color: palette.accent, fontWeight: "700" }}>
              {dailyGoal.todayMinutes}m
            </Text>{" "}
            / {dailyGoal.targetMinutes}m
          </Text>
          <View style={styles.miniBarBg}>
            <View
              style={[
                styles.miniBarFill,
                {
                  width: `${dailyGoal.progressPercent}%`,
                  backgroundColor: palette.accent,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.streakPill}>
          <Text style={styles.streakText}>🔥 {streaks.currentStreak}d</Text>
        </View>
      </View>

      {/* Mode Selector Tabs */}
      <View style={styles.modeTabs}>
        {MODES.map((m) => {
          const isActive = timerMode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => void switchMode(m.id)}
              style={[
                styles.modeTab,
                isActive && {
                  backgroundColor: COLORS.textMain,
                },
              ]}
            >
              <Text
                style={[
                  styles.modeTabText,
                  isActive && { color: COLORS.textInvert, fontWeight: "700" },
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Main Circular Progress Timer */}
      <View style={styles.ringWrapper}>
        <Svg width={RING_SIZE} height={RING_SIZE}>
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke="rgba(234, 230, 223, 0.08)"
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
          />
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke={palette.accent}
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            rotation="-90"
            origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
          />
        </Svg>

        <View style={styles.ringCenter}>
          <Text style={styles.timerDigits}>
            {formatTime(timeLeft, settings.hideSeconds)}
          </Text>
          <Text style={styles.timerModeLabel}>
            {timerStatus === "running"
              ? palette.label
              : timerStatus === "paused"
                ? "PAUSED"
                : `READY · ${palette.label}`}
          </Text>
          {timerStatus === "running" && endTime ? (
            <View
              style={[
                styles.deadlineBadge,
                { backgroundColor: palette.accentSoft },
              ]}
            >
              <Text style={[styles.deadlineText, { color: palette.accent }]}>
                Ends at {formatClockTime(endTime)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Primary Controls */}
      <View style={styles.controlsRow}>
        <Pressable
          onPress={() => void resetTimer()}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && styles.pressed,
          ]}
          accessibilityLabel="Reset timer"
        >
          <Text style={styles.secondaryBtnIcon}>↺</Text>
        </Pressable>

        <Pressable
          onPress={() =>
            timerStatus === "running" ? void pauseTimer() : void startTimer()
          }
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              borderColor: palette.accent,
              backgroundColor:
                timerStatus === "running"
                  ? palette.accentSoft
                  : palette.accent,
            },
            pressed && styles.pressed,
          ]}
          accessibilityLabel={
            timerStatus === "running" ? "Pause timer" : "Start timer"
          }
        >
          <Text
            style={[
              styles.primaryBtnIcon,
              {
                color:
                  timerStatus === "running"
                    ? palette.accent
                    : COLORS.textInvert,
              },
            ]}
          >
            {timerStatus === "running" ? "❚❚" : "▶"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => void skipTimer()}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && styles.pressed,
          ]}
          accessibilityLabel="Skip session"
        >
          <Text style={styles.secondaryBtnIcon}>⏭</Text>
        </Pressable>
      </View>

      {/* Session Intention Card */}
      <View style={styles.card}>
        <Pressable
          style={styles.cardHeader}
          onPress={() => setIntentionExpanded((v) => !v)}
        >
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.cardTitle}>Session Intention</Text>
            {!intentionExpanded && (intention.subject || activeTask) ? (
              <Text style={styles.cardPreview} numberOfLines={1}>
                {intention.subject || activeTask?.title}
                {intention.chapter ? ` · ${intention.chapter}` : ""}
              </Text>
            ) : null}
          </View>
          <Text style={styles.chevron}>{intentionExpanded ? "▲" : "▼"}</Text>
        </Pressable>

        {intentionExpanded ? (
          <View style={styles.intentionBody}>
            {activeTask ? (
              <View style={styles.linkedTaskChip}>
                <Text style={styles.linkedTaskText} numberOfLines={1}>
                  🎯 Active Task: {activeTask.title}
                </Text>
              </View>
            ) : null}

            <TextInput
              style={styles.input}
              placeholder="Subject (e.g. Physics, DSA, Reading)"
              placeholderTextColor={COLORS.textMuted}
              value={intention.subject}
              onChangeText={(text) => updateIntention({ subject: text })}
            />
            <TextInput
              style={styles.input}
              placeholder="Chapter or specific goal (optional)"
              placeholderTextColor={COLORS.textMuted}
              value={intention.chapter}
              onChangeText={(text) => updateIntention({ chapter: text })}
            />
          </View>
        ) : null}
      </View>

      {/* Ambient Sound Bar */}
      <View style={styles.card}>
        <View style={styles.ambientHeader}>
          <Text style={styles.cardTitle}>Ambient Sound</Text>
          <Pressable
            onPress={() => void toggleAmbient()}
            style={[
              styles.ambientToggleBtn,
              ambientPlaying && {
                borderColor: palette.accent,
                backgroundColor: palette.accentSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.ambientToggleText,
                ambientPlaying && { color: palette.accent },
              ]}
            >
              {ambientPlaying ? "Pause Audio" : "Play Audio"}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {AMBIENT_PRESETS.map((preset) => {
            const selected = settings.offlineSoundId === preset.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => updateSettings({ offlineSoundId: preset.id })}
                style={[
                  styles.presetChip,
                  selected && {
                    borderColor: palette.accent,
                    backgroundColor: palette.accentSoft,
                  },
                ]}
              >
                <Text style={styles.presetIcon}>{preset.icon}</Text>
                <Text
                  style={[
                    styles.presetLabel,
                    selected && { color: COLORS.textMain, fontWeight: "700" },
                  ]}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 18,
  },
  topStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  goalPill: {
    flex: 1,
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 6,
  },
  goalPillText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  miniBarBg: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(234, 230, 223, 0.08)",
    overflow: "hidden",
  },
  miniBarFill: {
    height: "100%",
    borderRadius: 2,
  },
  streakPill: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  streakText: {
    color: COLORS.textMain,
    fontSize: 14,
    fontWeight: "700",
  },
  modeTabs: {
    flexDirection: "row",
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 16,
    padding: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  modeTabText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  ringWrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  timerDigits: {
    fontSize: 56,
    fontWeight: "700",
    color: COLORS.textMain,
    fontVariant: ["tabular-nums"],
    letterSpacing: -1.5,
  },
  timerModeLabel: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.8,
    color: COLORS.textMuted,
  },
  deadlineBadge: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  deadlineText: {
    fontSize: 12,
    fontWeight: "600",
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    marginBottom: 4,
  },
  primaryBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnIcon: {
    fontSize: 26,
    fontWeight: "700",
  },
  secondaryBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnIcon: {
    fontSize: 20,
    color: COLORS.textMain,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
  card: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 20,
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardHeaderLeft: {
    flex: 1,
    paddingRight: 8,
  },
  cardTitle: {
    color: COLORS.textMain,
    fontSize: 14,
    fontWeight: "700",
  },
  cardPreview: {
    color: COLORS.accentWork,
    fontSize: 12,
    marginTop: 2,
  },
  chevron: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  intentionBody: {
    marginTop: 12,
    gap: 10,
  },
  linkedTaskChip: {
    backgroundColor: "rgba(201, 162, 107, 0.12)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  linkedTaskText: {
    color: COLORS.accentWork,
    fontSize: 12,
    fontWeight: "600",
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textMain,
    fontSize: 14,
  },
  ambientHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  ambientToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    backgroundColor: COLORS.btnSecondaryBg,
  },
  ambientToggleText: {
    color: COLORS.textMain,
    fontSize: 12,
    fontWeight: "600",
  },
  presetRow: {
    gap: 8,
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  presetIcon: {
    fontSize: 14,
  },
  presetLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
});
