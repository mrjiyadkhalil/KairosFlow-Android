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
import { COLORS } from "../theme/colors";
import { getLocalDateString } from "../lib/sessionData";

function formatHoursMinutes(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  if (safe < 60) return `${safe}m`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function StatsScreen() {
  const {
    dailyGoal,
    streaks,
    weeklySummary,
    achievements,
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
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Quick Stats Grid */}
      <View style={styles.quickGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {formatHoursMinutes(dailyGoal.todayMinutes)}
          </Text>
          <Text style={styles.statLabel}>TODAY</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: COLORS.accentWork }]}>
            {streaks.currentStreak}d
          </Text>
          <Text style={styles.statLabel}>STREAK</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: COLORS.accentShort }]}>
            {formatHoursMinutes(weeklySummary.totalWeeklyMinutes)}
          </Text>
          <Text style={styles.statLabel}>THIS WEEK</Text>
        </View>
      </View>

      {/* Daily Goal Card */}
      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Daily Focus Goal</Text>
          <Text style={styles.panelAccent}>{dailyGoal.progressPercent}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${dailyGoal.progressPercent}%`,
                backgroundColor: dailyGoal.isCompleted
                  ? COLORS.accentShort
                  : COLORS.accentWork,
              },
            ]}
          />
        </View>
        <Text style={styles.panelSubtext}>
          {dailyGoal.isCompleted
            ? `Goal reached! ${dailyGoal.todayMinutes} / ${dailyGoal.targetMinutes} mins completed.`
            : `${dailyGoal.remainingMinutes} mins remaining to reach your ${dailyGoal.targetMinutes}m daily target.`}
        </Text>
      </View>

      {/* Weekly Bar Chart (Saturday to Friday cycle) */}
      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Weekly Focus (Sat–Fri)</Text>
          <Text style={styles.panelSubtext}>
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
                ? COLORS.accentShort
                : day.isToday
                  ? COLORS.accentWork
                  : "rgba(201, 162, 107, 0.55)";

              return (
                <React.Fragment key={day.date}>
                  <Rect
                    x={startX}
                    y={20}
                    width={barWidth}
                    height={maxBarH}
                    rx={6}
                    fill="rgba(234, 230, 223, 0.05)"
                  />
                  <Rect
                    x={startX}
                    y={y}
                    width={barWidth}
                    height={barH}
                    rx={6}
                    fill={fill}
                  />
                  {day.minutes > 0 ? (
                    <SvgText
                      x={startX + barWidth / 2}
                      y={y - 5}
                      fontSize="9"
                      fontWeight="700"
                      fill={COLORS.textMain}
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
                    fill={day.isToday ? COLORS.accentWork : COLORS.textMuted}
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
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Log Manual Focus</Text>
        <View style={styles.manualRow}>
          <TextInput
            style={[styles.input, { width: 84, textAlign: "center" }]}
            keyboardType="number-pad"
            value={manualMinutes}
            onChangeText={setManualMinutes}
            placeholder="Mins"
            placeholderTextColor={COLORS.textMuted}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={manualNote}
            onChangeText={setManualNote}
            placeholder="Subject or note (optional)"
            placeholderTextColor={COLORS.textMuted}
          />
          <Pressable style={styles.addBtn} onPress={handleManualAdd}>
            <Text style={styles.addBtnText}>+ Log</Text>
          </Pressable>
        </View>
      </View>

      {/* Achievements */}
      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Achievements</Text>
          <Text style={styles.panelAccent}>
            {unlockedCount}/{achievements.length}
          </Text>
        </View>
        <View style={styles.badgesGrid}>
          {achievements.map((a) => (
            <View
              key={a.id}
              style={[styles.badgeCard, !a.unlocked && styles.badgeLocked]}
            >
              <Text style={styles.badgeIcon}>{a.icon}</Text>
              <Text style={styles.badgeTitle} numberOfLines={1}>
                {a.title}
              </Text>
              <Text style={styles.badgePct}>
                {a.unlocked ? "Unlocked" : `${a.progress}%`}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Recent Sessions */}
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Recent Sessions</Text>
        {sessions.length === 0 ? (
          <Text style={styles.emptyText}>
            No sessions recorded yet. Complete your first Pomodoro!
          </Text>
        ) : (
          sessions.slice(0, 10).map((s) => (
            <View key={s.id} style={styles.sessionRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sessionTitle} numberOfLines={1}>
                  {s.subject || s.taskTitle || s.category || "Focus Session"}
                </Text>
                <Text style={styles.sessionMeta}>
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
                </Text>
              </View>
              <Text style={styles.sessionDuration}>{s.durationMinutes}m</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgBase,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 16,
  },
  quickGrid: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  statLabel: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: COLORS.textMuted,
  },
  panel: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  panelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  panelTitle: {
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: "700",
  },
  panelAccent: {
    color: COLORS.accentWork,
    fontSize: 14,
    fontWeight: "700",
  },
  panelSubtext: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(234, 230, 223, 0.08)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  chartWrap: {
    alignItems: "center",
  },
  manualRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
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
  addBtn: {
    backgroundColor: COLORS.accentWork,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  addBtnText: {
    color: COLORS.textInvert,
    fontWeight: "700",
    fontSize: 13,
  },
  badgesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  badgeCard: {
    width: "31%",
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: "rgba(201, 162, 107, 0.3)",
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
  },
  badgeLocked: {
    opacity: 0.45,
    borderColor: COLORS.cardBorder,
  },
  badgeIcon: {
    fontSize: 22,
  },
  badgeTitle: {
    marginTop: 4,
    color: COLORS.textMain,
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  badgePct: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 10,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    gap: 12,
  },
  sessionTitle: {
    color: COLORS.textMain,
    fontSize: 14,
    fontWeight: "600",
  },
  sessionMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  sessionDuration: {
    color: COLORS.accentWork,
    fontSize: 14,
    fontWeight: "700",
  },
});
