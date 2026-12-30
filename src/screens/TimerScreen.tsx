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
import { getModePalette } from "../theme/colors";
import { AMBIENT_PRESETS } from "../lib/sound";
import { TIMER_PRESETS } from "../constants/kairos";
import { TreeSvg, getTreeStageLabel } from "../components/TreeSvg";
import type { TimerMode } from "../types/kairos";

const RING_SIZE = 256;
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
    palette: themePalette,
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
    isStrictLocked,
    emergencyPausesRemaining,
    zenMode,
    setZenMode,
    startTimer,
    pauseTimer,
    resetTimer,
    skipTimer,
    switchMode,
    applyPreset,
    toggleAmbient,
    updateIntention,
    updateSettings,
  } = useKairos();

  const [intentionExpanded, setIntentionExpanded] = useState(false);

  const modePalette = getModePalette(timerMode);
  const activeAccent =
    timerMode === "work" ? themePalette.accent : modePalette.accent;
  const activeSoft =
    timerMode === "work" ? themePalette.accentSoft : modePalette.accentSoft;

  const progress =
    totalSeconds > 0
      ? Math.max(0, Math.min(1, (totalSeconds - timeLeft) / totalSeconds))
      : 0;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);

  const activeTask = tasks.find(
    (t) => t.id === (intention.taskId || activeTaskId)
  );

  // Minimal Zen Mode view
  if (zenMode) {
    return (
      <View
        style={[
          styles.zenContainer,
          { backgroundColor: themePalette.bg },
        ]}
      >
        <Pressable
          style={[
            styles.exitZenBtn,
            {
              backgroundColor: themePalette.panel,
              borderColor: themePalette.border,
            },
          ]}
          onPress={() => setZenMode(false)}
        >
          <Text style={[styles.exitZenText, { color: themePalette.muted }]}>
            Exit Zen Mode
          </Text>
        </Pressable>

        {timerMode === "work" ? (
          <TreeSvg
            type={settings.selectedTreeType || "oak"}
            progress={timerStatus === "idle" ? 0 : progress}
            size={92}
          />
        ) : null}

        <Text style={[styles.zenDigits, { color: themePalette.text }]}>
          {formatTime(timeLeft, settings.hideSeconds)}
        </Text>

        <Text style={[styles.timerModeLabel, { color: themePalette.muted }]}>
          {intention.subject || activeTask?.title || modePalette.label}
        </Text>

        {timerStatus === "running" && endTime ? (
          <View style={[styles.deadlineBadge, { backgroundColor: activeSoft }]}>
            <Text style={[styles.deadlineText, { color: activeAccent }]}>
              Ends at {formatClockTime(endTime)}
            </Text>
          </View>
        ) : null}

        <View style={[styles.controlsRow, { marginTop: 28 }]}>
          <Pressable
            onPress={() => void resetTimer()}
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: themePalette.panel,
                borderColor: themePalette.border,
              },
            ]}
          >
            <Text style={[styles.secondaryBtnIcon, { color: themePalette.text }]}>
              ↺
            </Text>
          </Pressable>
          <Pressable
            onPress={() =>
              timerStatus === "running" ? void pauseTimer() : void startTimer()
            }
            style={[
              styles.primaryBtn,
              {
                borderColor: activeAccent,
                backgroundColor:
                  timerStatus === "running" ? activeSoft : activeAccent,
              },
            ]}
          >
            <Text
              style={[
                styles.primaryBtnIcon,
                {
                  color:
                    timerStatus === "running"
                      ? activeAccent
                      : themePalette.accentText,
                },
              ]}
            >
              {timerStatus === "running" ? "❚❚" : "▶"}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: themePalette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Status Strip: Daily Goal + Streak + Strict Toggle */}
      <View style={styles.topStrip}>
        <View
          style={[
            styles.goalPill,
            {
              backgroundColor: themePalette.panel,
              borderColor: themePalette.border,
            },
          ]}
        >
          <Text style={[styles.goalPillText, { color: themePalette.muted }]}>
            Today:{" "}
            <Text style={{ color: activeAccent, fontWeight: "700" }}>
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
                  backgroundColor: activeAccent,
                },
              ]}
            />
          </View>
        </View>

        <View
          style={[
            styles.streakPill,
            {
              backgroundColor: themePalette.panel,
              borderColor: themePalette.border,
            },
          ]}
        >
          <Text style={[styles.streakText, { color: themePalette.text }]}>
            🔥 {streaks.currentStreak}d
          </Text>
        </View>

        <Pressable
          disabled={isStrictLocked}
          onPress={() =>
            updateSettings({ strictMode: !settings.strictMode })
          }
          style={[
            styles.streakPill,
            {
              backgroundColor: settings.strictMode
                ? "rgba(217, 107, 107, 0.16)"
                : themePalette.panel,
              borderColor: settings.strictMode
                ? "rgba(217, 107, 107, 0.45)"
                : themePalette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.streakText,
              {
                color: settings.strictMode ? "#fca5a5" : themePalette.muted,
                fontSize: 12,
              },
            ]}
          >
            🛡 {settings.strictMode ? "Strict" : "Normal"}
          </Text>
        </Pressable>
      </View>

      {/* Mode Selector Tabs */}
      <View
        style={[
          styles.modeTabs,
          {
            backgroundColor: themePalette.panel,
            borderColor: themePalette.border,
          },
        ]}
      >
        {MODES.map((m) => {
          const isActive = timerMode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => void switchMode(m.id)}
              style={[
                styles.modeTab,
                isActive && {
                  backgroundColor: themePalette.text,
                },
              ]}
            >
              <Text
                style={[
                  styles.modeTabText,
                  { color: themePalette.muted },
                  isActive && {
                    color: themePalette.bg,
                    fontWeight: "700",
                  },
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Main Circular Progress Timer + Growing Tree */}
      <View style={styles.ringWrapper}>
        <Svg width={RING_SIZE} height={RING_SIZE}>
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke="rgba(152, 147, 138, 0.16)"
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
          />
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke={activeAccent}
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
          {timerMode === "work" ? (
            <TreeSvg
              type={settings.selectedTreeType || "oak"}
              progress={timerStatus === "idle" ? 0 : progress}
              size={62}
            />
          ) : null}

          <Text style={[styles.timerDigits, { color: themePalette.text }]}>
            {formatTime(timeLeft, settings.hideSeconds)}
          </Text>

          <Text style={[styles.timerModeLabel, { color: themePalette.muted }]}>
            {timerStatus === "running"
              ? timerMode === "work"
                ? getTreeStageLabel(progress).toUpperCase()
                : modePalette.label
              : timerStatus === "paused"
                ? "PAUSED"
                : `READY · ${modePalette.label}`}
          </Text>

          {timerStatus === "running" && endTime ? (
            <View
              style={[styles.deadlineBadge, { backgroundColor: activeSoft }]}
            >
              <Text style={[styles.deadlineText, { color: activeAccent }]}>
                Ends at {formatClockTime(endTime)}
              </Text>
            </View>
          ) : null}

          {isStrictLocked ? (
            <Text style={styles.strictHint}>
              🛡 Emergency pauses left: {emergencyPausesRemaining}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Primary Controls */}
      <View style={styles.controlsRow}>
        <Pressable
          onPress={() => void resetTimer()}
          style={({ pressed }) => [
            styles.secondaryBtn,
            {
              backgroundColor: themePalette.panel,
              borderColor: themePalette.border,
            },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.secondaryBtnIcon, { color: themePalette.text }]}>
            ↺
          </Text>
        </Pressable>

        <Pressable
          onPress={() =>
            timerStatus === "running" ? void pauseTimer() : void startTimer()
          }
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              borderColor: activeAccent,
              backgroundColor:
                timerStatus === "running" ? activeSoft : activeAccent,
            },
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.primaryBtnIcon,
              {
                color:
                  timerStatus === "running"
                    ? activeAccent
                    : themePalette.accentText,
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
            {
              backgroundColor: themePalette.panel,
              borderColor: themePalette.border,
            },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.secondaryBtnIcon, { color: themePalette.text }]}>
            ⏭
          </Text>
        </Pressable>
      </View>

      {/* Quick Timer Presets */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presetRow}
      >
        {TIMER_PRESETS.map((p) => {
          const isSelected =
            settings.workDuration === p.work &&
            settings.shortDuration === p.shortBreak &&
            settings.longDuration === p.longBreak;
          return (
            <Pressable
              key={p.id}
              disabled={isStrictLocked}
              onPress={() => applyPreset(p.work, p.shortBreak, p.longBreak)}
              style={[
                styles.presetChip,
                {
                  backgroundColor: isSelected ? activeSoft : themePalette.panel,
                  borderColor: isSelected ? activeAccent : themePalette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.presetLabel,
                  { color: isSelected ? activeAccent : themePalette.muted },
                ]}
              >
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Session Intention Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: themePalette.panel,
            borderColor: themePalette.border,
          },
        ]}
      >
        <Pressable
          style={styles.cardHeader}
          onPress={() => setIntentionExpanded((v) => !v)}
        >
          <View style={styles.cardHeaderLeft}>
            <Text style={[styles.cardTitle, { color: themePalette.text }]}>
              Session Intention
            </Text>
            {!intentionExpanded && (intention.subject || activeTask) ? (
              <Text
                style={[styles.cardPreview, { color: activeAccent }]}
                numberOfLines={1}
              >
                {intention.subject || activeTask?.title}
                {intention.chapter ? ` · ${intention.chapter}` : ""}
              </Text>
            ) : null}
          </View>
          <Text style={[styles.chevron, { color: themePalette.muted }]}>
            {intentionExpanded ? "▲" : "▼"}
          </Text>
        </Pressable>

        {intentionExpanded ? (
          <View style={styles.intentionBody}>
            {activeTask ? (
              <View
                style={[
                  styles.linkedTaskChip,
                  { backgroundColor: activeSoft },
                ]}
              >
                <Text
                  style={[styles.linkedTaskText, { color: activeAccent }]}
                  numberOfLines={1}
                >
                  🎯 Active Task: {activeTask.title}
                </Text>
              </View>
            ) : null}

            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: themePalette.inputBg,
                  borderColor: themePalette.border,
                  color: themePalette.text,
                },
              ]}
              placeholder="Subject (e.g. Physics, DSA, Reading)"
              placeholderTextColor={themePalette.muted}
              value={intention.subject}
              onChangeText={(text) => updateIntention({ subject: text })}
            />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: themePalette.inputBg,
                  borderColor: themePalette.border,
                  color: themePalette.text,
                },
              ]}
              placeholder="Chapter or specific goal (optional)"
              placeholderTextColor={themePalette.muted}
              value={intention.chapter}
              onChangeText={(text) => updateIntention({ chapter: text })}
            />
          </View>
        ) : null}
      </View>

      {/* Ambient Sound Bar */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: themePalette.panel,
            borderColor: themePalette.border,
          },
        ]}
      >
        <View style={styles.ambientHeader}>
          <Text style={[styles.cardTitle, { color: themePalette.text }]}>
            Ambient Studio
          </Text>
          <Pressable
            onPress={() => void toggleAmbient()}
            style={[
              styles.ambientToggleBtn,
              {
                borderColor: ambientPlaying
                  ? activeAccent
                  : themePalette.border,
                backgroundColor: ambientPlaying
                  ? activeSoft
                  : themePalette.card,
              },
            ]}
          >
            <Text
              style={[
                styles.ambientToggleText,
                { color: ambientPlaying ? activeAccent : themePalette.text },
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
                  {
                    backgroundColor: selected
                      ? activeSoft
                      : themePalette.card,
                    borderColor: selected ? activeAccent : themePalette.border,
                  },
                ]}
              >
                <Text style={styles.presetIcon}>{preset.icon}</Text>
                <Text
                  style={[
                    styles.presetLabel,
                    {
                      color: selected ? themePalette.text : themePalette.muted,
                    },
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
  container: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 14,
  },
  zenContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  exitZenBtn: {
    position: "absolute",
    top: 18,
    right: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  exitZenText: { fontSize: 12, fontWeight: "600" },
  zenDigits: {
    fontSize: 72,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    letterSpacing: -2,
    marginTop: 12,
  },
  topStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  goalPill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 5,
  },
  goalPillText: { fontSize: 11, fontWeight: "600" },
  miniBarBg: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(152, 147, 138, 0.18)",
    overflow: "hidden",
  },
  miniBarFill: { height: "100%", borderRadius: 2 },
  streakPill: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 12,
  },
  streakText: { fontSize: 13, fontWeight: "700" },
  modeTabs: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 16,
    padding: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: "center",
  },
  modeTabText: { fontSize: 12, fontWeight: "600" },
  ringWrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 4,
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  timerDigits: {
    fontSize: 48,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    letterSpacing: -1.5,
  },
  timerModeLabel: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  deadlineBadge: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  deadlineText: { fontSize: 11, fontWeight: "600" },
  strictHint: {
    marginTop: 4,
    fontSize: 10,
    color: "#fca5a5",
    fontWeight: "600",
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
  },
  primaryBtn: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnIcon: { fontSize: 24, fontWeight: "700" },
  secondaryBtn: {
    width: 50,
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnIcon: { fontSize: 19 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.96 }] },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 15,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardHeaderLeft: { flex: 1, paddingRight: 8 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  cardPreview: { fontSize: 12, marginTop: 2 },
  chevron: { fontSize: 12 },
  intentionBody: { marginTop: 12, gap: 10 },
  linkedTaskChip: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  linkedTaskText: { fontSize: 12, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  ambientHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  ambientToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  ambientToggleText: { fontSize: 12, fontWeight: "600" },
  presetRow: { gap: 8 },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  presetIcon: { fontSize: 13 },
  presetLabel: { fontSize: 12, fontWeight: "600" },
});
