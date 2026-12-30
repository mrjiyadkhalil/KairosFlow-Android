import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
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
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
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
import type { Settings, TimerMode } from "../types/kairos";

const RING_SIZE = 256;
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
    zenLandscape,
    toggleZenLandscape,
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
  const { width, height } = useWindowDimensions();
  const isLandscapeLayout = width > height;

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

  // True Fullscreen Focus Mode (Portrait by default; user can rotate to Landscape)
  if (zenMode) {
    const lockedRunning = timerStatus === "running" && timerMode === "work";
    return (
      <View
        style={[
          styles.zenContainer,
          {
            backgroundColor: themePalette.bg,
            paddingHorizontal: isLandscapeLayout ? 28 : 20,
            paddingVertical: isLandscapeLayout ? 18 : 34,
          },
        ]}
      >
        {/* Top bar in fullscreen focus */}
        <View style={styles.zenTopBar}>
          <View
            style={[
              styles.zenStatusPill,
              {
                backgroundColor: themePalette.panel,
                borderColor: themePalette.border,
              },
            ]}
          >
            <Lock size={12} color={activeAccent} />
            <Text
              style={[styles.zenStatusText, { color: themePalette.muted }]}
              numberOfLines={1}
            >
              {lockedRunning
                ? settings.strictMode
                  ? `Strict · ${emergencyPausesRemaining} pauses left`
                  : "Focus Active"
                : modePalette.label}
            </Text>
          </View>

          <View style={styles.zenTopActions}>
            <Pressable
              style={[
                styles.exitZenBtn,
                {
                  backgroundColor: themePalette.panel,
                  borderColor: zenLandscape
                    ? activeAccent
                    : themePalette.border,
                },
              ]}
              onPress={toggleZenLandscape}
              accessibilityLabel={
                zenLandscape ? "Switch to Portrait" : "Switch to Landscape"
              }
            >
              <RotateCw size={14} color={activeAccent} />
              <Text
                style={[styles.exitZenText, { color: themePalette.text }]}
              >
                {zenLandscape ? "Portrait" : "Landscape"}
              </Text>
            </Pressable>

            {!lockedRunning ? (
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
                <Text
                  style={[styles.exitZenText, { color: themePalette.muted }]}
                >
                  Exit
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Centered Fullscreen Timer */}
        <View style={styles.zenCenter}>
          <Text
            style={[
              styles.zenDigits,
              {
                color: themePalette.text,
                fontSize: isLandscapeLayout ? 104 : 78,
                lineHeight: isLandscapeLayout ? 112 : 86,
              },
            ]}
          >
            {formatTime(timeLeft, settings.hideSeconds)}
          </Text>

          <Text style={[styles.zenSubject, { color: themePalette.muted }]}>
            {intention.subject || activeTask?.title || modePalette.label}
            {intention.chapter ? ` · ${intention.chapter}` : ""}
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
        </View>

        {/* Bottom Landscape Controls */}
        <View style={styles.zenControls}>
          <Pressable
            onPress={() => void resetTimer()}
            style={[
              styles.zenActionBtn,
              {
                backgroundColor: themePalette.panel,
                borderColor: themePalette.border,
              },
            ]}
          >
            <RotateCcw size={17} color={themePalette.text} />
            <Text style={[styles.zenActionLabel, { color: themePalette.text }]}>
              End
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              timerStatus === "running" ? void pauseTimer() : void startTimer()
            }
            style={[
              styles.zenPrimaryBtn,
              {
                borderColor: activeAccent,
                backgroundColor:
                  timerStatus === "running" ? activeSoft : activeAccent,
              },
            ]}
          >
            {timerStatus === "running" ? (
              <>
                <Pause size={18} color={activeAccent} fill={activeAccent} />
                <Text style={[styles.zenPrimaryLabel, { color: activeAccent }]}>
                  Pause
                </Text>
              </>
            ) : (
              <>
                <Play
                  size={18}
                  color={themePalette.accentText}
                  fill={themePalette.accentText}
                />
                <Text
                  style={[
                    styles.zenPrimaryLabel,
                    { color: themePalette.accentText },
                  ]}
                >
                  Resume
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: themePalette.bg }]}>
      {/* Subtle Zen Radial Top Glow matching Website globals.css */}
      <View style={styles.glowBg} pointerEvents="none">
        <Svg width="100%" height={240}>
          <Defs>
            <RadialGradient id="topGlow" cx="50%" cy="15%" r="65%">
              <Stop offset="0%" stopColor={activeAccent} stopOpacity="0.14" />
              <Stop offset="100%" stopColor={activeAccent} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="240" fill="url(#topGlow)" />
        </Svg>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Status Strip: Daily Goal + Streak */}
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

        {/* Ultra-Minimal Website Circular Progress Ring (No Forest Tree) */}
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
            <Text style={[styles.timerDigits, { color: themePalette.text }]}>
              {formatTime(timeLeft, settings.hideSeconds)}
            </Text>

            <Text
              style={[styles.timerModeLabel, { color: themePalette.muted }]}
            >
              {timerStatus === "running"
                ? modePalette.label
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
                Strict · {emergencyPausesRemaining} emergency pauses left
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

        {/* Clear Strict Mode + Fullscreen Landscape Lock Action Bar */}
        <View style={styles.focusActionRow}>
          <Pressable
            disabled={isStrictLocked}
            onPress={() =>
              updateSettings({ strictMode: !settings.strictMode })
            }
            style={[
              styles.focusActionBtn,
              {
                backgroundColor: settings.strictMode
                  ? "rgba(217, 107, 107, 0.14)"
                  : themePalette.panel,
                borderColor: settings.strictMode
                  ? "rgba(217, 107, 107, 0.45)"
                  : themePalette.border,
              },
            ]}
          >
            <Shield
              size={15}
              color={settings.strictMode ? "#fca5a5" : themePalette.muted}
            />
            <Text
              style={[
                styles.focusActionText,
                {
                  color: settings.strictMode ? "#fca5a5" : themePalette.text,
                },
              ]}
            >
              Strict Mode: {settings.strictMode ? "ON" : "OFF"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setZenMode(true)}
            style={[
              styles.focusActionBtn,
              {
                backgroundColor: themePalette.panel,
                borderColor: themePalette.border,
              },
            ]}
          >
            <Maximize2 size={15} color={activeAccent} />
            <Text style={[styles.focusActionText, { color: themePalette.text }]}>
              Fullscreen Lock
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
                Ambient Sound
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
    height: 240,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 14,
  },
  zenContainer: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 28,
    paddingVertical: 18,
  },
  zenTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  zenTopActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  zenStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 1,
  },
  zenStatusText: { fontSize: 12, fontFamily: FONTS.medium },
  exitZenBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  exitZenText: { fontSize: 12, fontFamily: FONTS.semiBold },
  zenCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  zenDigits: {
    fontSize: 96,
    fontFamily: FONTS.bold,
    fontVariant: ["tabular-nums"],
    letterSpacing: -3,
    lineHeight: 102,
  },
  zenSubject: {
    marginTop: 4,
    fontSize: 14,
    fontFamily: FONTS.medium,
    letterSpacing: 0.6,
  },
  zenControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  zenActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  zenActionLabel: { fontSize: 14, fontFamily: FONTS.semiBold },
  zenPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 2,
  },
  zenPrimaryLabel: { fontSize: 14, fontFamily: FONTS.bold },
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
    paddingHorizontal: 12,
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
    marginVertical: 6,
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  timerDigits: {
    fontSize: 56,
    fontFamily: FONTS.bold,
    fontVariant: ["tabular-nums"],
    letterSpacing: -1.5,
  },
  timerModeLabel: {
    marginTop: 4,
    fontSize: 11,
    fontFamily: FONTS.bold,
    letterSpacing: 1.6,
  },
  deadlineBadge: {
    marginTop: 8,
    paddingHorizontal: 11,
    paddingVertical: 3,
    borderRadius: 999,
  },
  deadlineText: { fontSize: 11, fontFamily: FONTS.semiBold },
  strictHint: {
    marginTop: 6,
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
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.78, transform: [{ scale: 0.96 }] },
  focusActionRow: {
    flexDirection: "row",
    gap: 10,
  },
  focusActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  focusActionText: { fontSize: 12.5, fontFamily: FONTS.semiBold },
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
