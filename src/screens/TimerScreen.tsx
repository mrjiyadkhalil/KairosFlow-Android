import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  Coffee,
  Flame,
  Headphones,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Target,
  Trees,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react-native";
import { useKairos } from "../context/KairosContext";
import { getModePalette } from "../theme/colors";
import { FONTS } from "../theme/typography";
import { AMBIENT_PRESETS } from "../lib/sound";
import { TIMER_PRESETS } from "../constants/kairos";
import { TreeSvg, getTreeStageLabel } from "../components/TreeSvg";
import type { Settings, TimerMode } from "../types/kairos";

const RING_SIZE = 258;
const STROKE_WIDTH = 9;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatTime(seconds: number, hideSeconds: boolean): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (hideSeconds && safe >= 60) return `${mins}m`;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatClockTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function renderAmbientIcon(id: Settings["offlineSoundId"], color: string) {
  switch (id) {
    case "rain":
      return <CloudRain size={14} color={color} />;
    case "forest":
      return <Trees size={14} color={color} />;
    case "cafe":
      return <Coffee size={14} color={color} />;
    case "brown":
      return <Waves size={14} color={color} />;
    case "none":
    default:
      return <VolumeX size={14} color={color} />;
  }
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
      <View style={[styles.zenContainer, { backgroundColor: themePalette.bg }]}>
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
          <Minimize2 size={14} color={themePalette.muted} />
          <Text style={[styles.exitZenText, { color: themePalette.muted }]}>
            Exit Zen
          </Text>
        </Pressable>

        {timerMode === "work" ? (
          <TreeSvg
            type={settings.selectedTreeType || "oak"}
            progress={timerStatus === "idle" ? 0 : progress}
            size={96}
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
            <RotateCcw size={20} color={themePalette.text} />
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
            {timerStatus === "running" ? (
              <Pause size={26} color={activeAccent} fill={activeAccent} />
            ) : (
              <Play
                size={26}
                color={themePalette.accentText}
                fill={themePalette.accentText}
                style={{ marginLeft: 3 }}
              />
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: themePalette.bg }]}>
      {/* Subtle Zen Radial Top Glow matching Web globals.css */}
      <View style={styles.glowBg} pointerEvents="none">
        <Svg width="100%" height={260}>
          <Defs>
            <RadialGradient id="topGlow" cx="50%" cy="15%" r="65%">
              <Stop offset="0%" stopColor={activeAccent} stopOpacity="0.14" />
              <Stop offset="100%" stopColor={activeAccent} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="260" fill="url(#topGlow)" />
        </Svg>
      </View>

      <ScrollView
        style={{ flex: 1 }}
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
              <Text style={{ color: activeAccent, fontFamily: FONTS.bold }}>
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
            <Flame size={14} color={activeAccent} />
            <Text style={[styles.streakText, { color: themePalette.text }]}>
              {streaks.currentStreak}d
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
            <Shield
              size={14}
              color={settings.strictMode ? "#fca5a5" : themePalette.muted}
            />
            <Text
              style={[
                styles.streakText,
                {
                  color: settings.strictMode ? "#fca5a5" : themePalette.muted,
                  fontSize: 12,
                },
              ]}
            >
              {settings.strictMode ? "Strict" : "Normal"}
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
                  isActive && { backgroundColor: themePalette.text },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    { color: themePalette.muted },
                    isActive && {
                      color: themePalette.bg,
                      fontFamily: FONTS.bold,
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
                size={64}
              />
            ) : null}

            <Text style={[styles.timerDigits, { color: themePalette.text }]}>
              {formatTime(timeLeft, settings.hideSeconds)}
            </Text>

            <Text
              style={[styles.timerModeLabel, { color: themePalette.muted }]}
            >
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
                Emergency pauses left: {emergencyPausesRemaining}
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
            accessibilityLabel="Reset timer"
          >
            <RotateCcw size={20} color={themePalette.text} />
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
            accessibilityLabel={
              timerStatus === "running" ? "Pause timer" : "Start timer"
            }
          >
            {timerStatus === "running" ? (
              <Pause size={26} color={activeAccent} fill={activeAccent} />
            ) : (
              <Play
                size={26}
                color={themePalette.accentText}
                fill={themePalette.accentText}
                style={{ marginLeft: 3 }}
              />
            )}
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
            accessibilityLabel="Skip session"
          >
            <SkipForward size={20} color={themePalette.text} />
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
                    backgroundColor: isSelected
                      ? activeSoft
                      : themePalette.panel,
                    borderColor: isSelected
                      ? activeAccent
                      : themePalette.border,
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
              <View style={styles.cardTitleRow}>
                <Target size={15} color={activeAccent} />
                <Text style={[styles.cardTitle, { color: themePalette.text }]}>
                  Session Intention
                </Text>
              </View>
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
            {intentionExpanded ? (
              <ChevronUp size={18} color={themePalette.muted} />
            ) : (
              <ChevronDown size={18} color={themePalette.muted} />
            )}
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
                  <Target size={13} color={activeAccent} />
                  <Text
                    style={[styles.linkedTaskText, { color: activeAccent }]}
                    numberOfLines={1}
                  >
                    Active Task: {activeTask.title}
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

        {/* Ambient Studio Bar */}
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
            <View style={styles.cardTitleRow}>
              <Headphones size={15} color={activeAccent} />
              <Text style={[styles.cardTitle, { color: themePalette.text }]}>
                Ambient Studio
              </Text>
            </View>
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
              <Volume2
                size={13}
                color={ambientPlaying ? activeAccent : themePalette.text}
              />
              <Text
                style={[
                  styles.ambientToggleText,
                  { color: ambientPlaying ? activeAccent : themePalette.text },
                ]}
              >
                {ambientPlaying ? "Pause" : "Play"}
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
              const iconColor = selected ? activeAccent : themePalette.muted;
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
                      borderColor: selected
                        ? activeAccent
                        : themePalette.border,
                    },
                  ]}
                >
                  {renderAmbientIcon(preset.id, iconColor)}
                  <Text
                    style={[
                      styles.presetLabel,
                      {
                        color: selected
                          ? themePalette.text
                          : themePalette.muted,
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  glowBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 260,
  },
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
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  exitZenText: { fontSize: 12, fontFamily: FONTS.semiBold },
  zenDigits: {
    fontSize: 72,
    fontFamily: FONTS.bold,
    fontVariant: ["tabular-nums"],
    letterSpacing: -2,
    marginTop: 12,
  },
  topStrip: { flexDirection: "row", alignItems: "center", gap: 8 },
  goalPill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 5,
  },
  goalPillText: { fontSize: 11, fontFamily: FONTS.medium },
  miniBarBg: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(152, 147, 138, 0.18)",
    overflow: "hidden",
  },
  miniBarFill: { height: "100%", borderRadius: 2 },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 12,
  },
  streakText: { fontSize: 13, fontFamily: FONTS.bold },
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
  modeTabText: { fontSize: 12, fontFamily: FONTS.semiBold },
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
    fontFamily: FONTS.bold,
    fontVariant: ["tabular-nums"],
    letterSpacing: -1.5,
  },
  timerModeLabel: {
    marginTop: 2,
    fontSize: 10,
    fontFamily: FONTS.bold,
    letterSpacing: 1.5,
  },
  deadlineBadge: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  deadlineText: { fontSize: 11, fontFamily: FONTS.semiBold },
  strictHint: {
    marginTop: 4,
    fontSize: 10,
    color: "#fca5a5",
    fontFamily: FONTS.semiBold,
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
  secondaryBtn: {
    width: 50,
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.78, transform: [{ scale: 0.96 }] },
  card: { borderWidth: 1, borderRadius: 20, padding: 15 },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardHeaderLeft: { flex: 1, paddingRight: 8 },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  cardTitle: { fontSize: 14, fontFamily: FONTS.bold },
  cardPreview: { fontSize: 12, marginTop: 3, fontFamily: FONTS.medium },
  intentionBody: { marginTop: 12, gap: 10 },
  linkedTaskChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  linkedTaskText: { fontSize: 12, fontFamily: FONTS.semiBold, flex: 1 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: FONTS.medium,
  },
  ambientHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  ambientToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  ambientToggleText: { fontSize: 12, fontFamily: FONTS.semiBold },
  presetRow: { gap: 8 },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  presetLabel: { fontSize: 12, fontFamily: FONTS.semiBold },
});
