import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Rect, Text as SvgText } from "react-native-svg";
import { useKairos } from "../context/KairosContext";
import { getLocalDateString } from "../lib/sessionData";

function formatHoursMinutes(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  if (safe < 60) return `${safe}m`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function formatSecs(secs: number): string {
  if (secs < 60) return `${secs}s`;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}

export function StatsScreen() {
  const {
    palette,
    dailyGoal,
    streaks,
    weeklySummary,
    achievements,
    honestStats,
    sessions,
    addManualLog,
  } = useKairos();

  const [manualMinutes, setManualMinutes] = useState("25");
  const [manualNote, setManualNote] = useState("");

  const maxBarMinutes = Math.max(
    dailyGoal.targetMinutes,
    ...weeklySummary.dailyBreakdown.map((d) => d.minutes),
    30
  );

  const handleManualAdd = () => {
    const mins = parseInt(manualMinutes, 10);
    if (!Number.isFinite(mins) || mins <= 0) return;
    addManualLog(getLocalDateString(new Date()), mins, manualNote);
    setManualNote("");
  };

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Quick Stats Grid */}
      <View style={styles.quickGrid}>
        <View
          style={[
            styles.statCard,
            { backgroundColor: palette.panel, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.statValue, { color: palette.text }]}>
            {formatHoursMinutes(dailyGoal.todayMinutes)}
          </Text>
          <Text style={[styles.statLabel, { color: palette.muted }]}>TODAY</Text>
        </View>
        <View
          style={[
            styles.statCard,
            { backgroundColor: palette.panel, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.statValue, { color: palette.accent }]}>
            {streaks.currentStreak}d
          </Text>
          <Text style={[styles.statLabel, { color: palette.muted }]}>STREAK</Text>
        </View>
        <View
          style={[
            styles.statCard,
            { backgroundColor: palette.panel, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.statValue, { color: "#7ea386" }]}>
            {formatHoursMinutes(weeklySummary.totalWeeklyMinutes)}
          </Text>
          <Text style={[styles.statLabel, { color: palette.muted }]}>
            THIS WEEK
          </Text>
        </View>
      </View>

      {/* Honest Focus Purity Card (Web + Windows Feature) */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.panelHeader}>
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            🛡 Honest Focus Purity
          </Text>
          <Text style={[styles.panelAccent, { color: palette.accent }]}>
            {honestStats.purityPercent !== null
              ? `${honestStats.purityPercent}%`
              : "100%"}
          </Text>
        </View>
        <View style={styles.purityRow}>
          <View style={[styles.purityChip, { backgroundColor: palette.card }]}>
            <Text style={[styles.purityLabel, { color: palette.muted }]}>
              Necessary Away
            </Text>
            <Text style={[styles.purityVal, { color: "#7ea386" }]}>
              {formatSecs(honestStats.necessarySeconds)}
            </Text>
          </View>
          <View style={[styles.purityChip, { backgroundColor: palette.card }]}>
            <Text style={[styles.purityLabel, { color: palette.muted }]}>
              Unnecessary Away
            </Text>
            <Text style={[styles.purityVal, { color: "#fca5a5" }]}>
              {formatSecs(honestStats.unnecessarySeconds)}
            </Text>
          </View>
          <View style={[styles.purityChip, { backgroundColor: palette.card }]}>
            <Text style={[styles.purityLabel, { color: palette.muted }]}>
              Interruptions
            </Text>
            <Text style={[styles.purityVal, { color: palette.text }]}>
              {honestStats.distractionCount}
            </Text>
          </View>
        </View>
      </View>

      {/* Daily Goal Card */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.panelHeader}>
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Daily Focus Goal
          </Text>
          <Text style={[styles.panelAccent, { color: palette.accent }]}>
            {dailyGoal.progressPercent}%
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${dailyGoal.progressPercent}%`,
                backgroundColor: dailyGoal.isCompleted
                  ? "#7ea386"
                  : palette.accent,
              },
            ]}
          />
        </View>
        <Text style={[styles.panelSubtext, { color: palette.muted }]}>
          {dailyGoal.isCompleted
            ? `Goal reached! ${dailyGoal.todayMinutes} / ${dailyGoal.targetMinutes} mins completed.`
            : `${dailyGoal.remainingMinutes} mins remaining to reach your ${dailyGoal.targetMinutes}m target.`}
        </Text>
      </View>

      {/* Weekly Bar Chart (Saturday to Friday cycle) */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.panelHeader}>
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Weekly Focus (Sat–Fri)
          </Text>
          <Text style={[styles.panelSubtext, { color: palette.muted }]}>
            {weeklySummary.daysGoalMet}/7 goals met
          </Text>
        </View>

        <View style={styles.chartWrap}>
          <Svg width="100%" height={156} viewBox="0 0 320 156">
            {weeklySummary.dailyBreakdown.map((day, idx) => {
              const barWidth = 28;
              const gap = 16;
              const startX = 12 + idx * (barWidth + gap);
              const maxBarH = 104;
              const barH = Math.max(
                4,
                Math.round((day.minutes / maxBarMinutes) * maxBarH)
              );
              const y = 124 - barH;
              const fill = day.goalMet
                ? "#7ea386"
                : day.isToday
                  ? palette.accent
                  : palette.accent;

              return (
                <React.Fragment key={day.date}>
                  <Rect
                    x={startX}
                    y={20}
                    width={barWidth}
                    height={maxBarH}
                    rx={6}
                    fill="rgba(152, 147, 138, 0.1)"
                  />
                  <Rect
                    x={startX}
                    y={y}
                    width={barWidth}
                    height={barH}
                    rx={6}
                    fill={fill}
                    opacity={day.goalMet || day.isToday ? 1 : 0.55}
                  />
                  {day.minutes > 0 ? (
                    <SvgText
                      x={startX + barWidth / 2}
                      y={y - 5}
                      fontSize="9"
                      fontWeight="700"
                      fill={palette.text}
                      textAnchor="middle"
                    >
                      {day.minutes}
                    </SvgText>
                  ) : null}
                  <SvgText
                    x={startX + barWidth / 2}
                    y={144}
                    fontSize="10"
                    fontWeight={day.isToday ? "700" : "500"}
                    fill={day.isToday ? palette.accent : palette.muted}
                    textAnchor="middle"
                  >
                    {day.dayLabel}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>
      </View>

      {/* Manual Focus Log */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.panelTitle, { color: palette.text }]}>
          Log Manual Focus
        </Text>
        <View style={styles.manualRow}>
          <TextInput
            style={[
              styles.input,
              {
                width: 78,
                textAlign: "center",
                backgroundColor: palette.inputBg,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            keyboardType="number-pad"
            value={manualMinutes}
            onChangeText={setManualMinutes}
            placeholder="Mins"
            placeholderTextColor={palette.muted}
          />
          <TextInput
            style={[
              styles.input,
              {
                flex: 1,
                backgroundColor: palette.inputBg,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            value={manualNote}
            onChangeText={setManualNote}
            placeholder="Subject or note (optional)"
            placeholderTextColor={palette.muted}
          />
          <Pressable
            style={[styles.addBtn, { backgroundColor: palette.accent }]}
            onPress={handleManualAdd}
          >
            <Text style={[styles.addBtnText, { color: palette.accentText }]}>
              + Log
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Achievements */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.panelHeader}>
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Achievements
          </Text>
          <Text style={[styles.panelAccent, { color: palette.accent }]}>
            {unlockedCount}/{achievements.length}
          </Text>
        </View>
        <View style={styles.badgesGrid}>
          {achievements.map((a) => (
            <View
              key={a.id}
              style={[
                styles.badgeCard,
                {
                  backgroundColor: palette.card,
                  borderColor: a.unlocked ? palette.accent : palette.border,
                },
                !a.unlocked && { opacity: 0.48 },
              ]}
            >
              <Text style={styles.badgeIcon}>{a.icon}</Text>
              <Text
                style={[styles.badgeTitle, { color: palette.text }]}
                numberOfLines={1}
              >
                {a.title}
              </Text>
              <Text style={[styles.badgePct, { color: palette.muted }]}>
                {a.unlocked ? "Unlocked" : `${a.progress}%`}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Recent Sessions */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.panelTitle, { color: palette.text }]}>
          Recent Sessions
        </Text>
        {sessions.length === 0 ? (
          <Text style={[styles.emptyText, { color: palette.muted }]}>
            No sessions recorded yet. Complete your first Pomodoro!
          </Text>
        ) : (
          sessions.slice(0, 12).map((s) => (
            <View
              key={s.id}
              style={[styles.sessionRow, { borderTopColor: palette.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.sessionTitle, { color: palette.text }]}
                  numberOfLines={1}
                >
                  {s.subject || s.taskTitle || s.category || "Focus Session"}
                </Text>
                <Text style={[styles.sessionMeta, { color: palette.muted }]}>
                  {s.startedAt
                    ? new Date(s.startedAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })
                    : "Recorded"}
                  {" · "}
                  {s.status}
                  {s.strictMode ? " · 🛡 Strict" : ""}
                </Text>
              </View>
              <Text style={[styles.sessionDuration, { color: palette.accent }]}>
                {s.durationMinutes}m
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 14,
  },
  quickGrid: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
  },
  statValue: { fontSize: 19, fontWeight: "700" },
  statLabel: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  panel: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  panelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  panelTitle: { fontSize: 15, fontWeight: "700" },
  panelAccent: { fontSize: 14, fontWeight: "700" },
  panelSubtext: { fontSize: 12 },
  purityRow: { flexDirection: "row", gap: 8 },
  purityChip: {
    flex: 1,
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
  },
  purityLabel: { fontSize: 10, fontWeight: "600", textAlign: "center" },
  purityVal: { fontSize: 14, fontWeight: "700", marginTop: 4 },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(152, 147, 138, 0.16)",
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 4 },
  chartWrap: { alignItems: "center" },
  manualRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  addBtn: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  addBtnText: { fontWeight: "700", fontSize: 13 },
  badgesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badgeCard: {
    width: "31%",
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
  },
  badgeIcon: { fontSize: 22 },
  badgeTitle: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  badgePct: { marginTop: 2, fontSize: 10 },
  emptyText: { fontSize: 13 },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 12,
  },
  sessionTitle: { fontSize: 14, fontWeight: "600" },
  sessionMeta: { fontSize: 11, marginTop: 2 },
  sessionDuration: { fontSize: 14, fontWeight: "700" },
});
