import React, { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Rect, Text as SvgText } from "react-native-svg";
import {
  Award,
  BookOpen,
  Calendar,
  Clock,
  Flame,
  Plus,
  Search,
  Shield,
  Target,
  Trash2,
  Trophy,
} from "lucide-react-native";
import { useKairos } from "../context/KairosContext";
import { getLocalDateString } from "../lib/sessionData";
import { FONTS } from "../theme/typography";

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

type StatusFilter = "all" | "completed" | "manual" | "abandoned";

export function StatsScreen() {
  const {
    palette,
    dailyGoal,
    streaks,
    weeklySummary,
    achievements,
    honestStats,
    subjectBreakdown,
    sessions,
    addManualLog,
    deleteSession,
  } = useKairos();

  const [manualMinutes, setManualMinutes] = useState("25");
  const [manualNote, setManualNote] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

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

  const filteredSessions = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return sessions.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (!q) return true;
      const hay = `${s.subject || ""} ${s.chapter || ""} ${s.taskTitle || ""} ${s.category || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sessions, historySearch, statusFilter]);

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
          <Clock size={16} color={palette.muted} />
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
          <Flame size={16} color={palette.accent} />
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
          <Calendar size={16} color="#7ea386" />
          <Text style={[styles.statValue, { color: "#7ea386" }]}>
            {formatHoursMinutes(weeklySummary.totalWeeklyMinutes)}
          </Text>
          <Text style={[styles.statLabel, { color: palette.muted }]}>
            THIS WEEK
          </Text>
        </View>
      </View>

      {/* Honest Focus Purity Card */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.panelHeader}>
          <View style={styles.titleRow}>
            <Shield size={16} color={palette.accent} />
            <Text style={[styles.panelTitle, { color: palette.text }]}>
              Honest Focus Purity
            </Text>
          </View>
          <Text style={[styles.panelAccent, { color: palette.accent }]}>
            {honestStats.purityPercent !== null
              ? `${honestStats.purityPercent}%`
              : "100%"}
          </Text>
        </View>
        <View style={styles.purityRow}>
          <View style={[styles.purityChip, { backgroundColor: palette.card }]}>
            <Text style={[styles.purityLabel, { color: palette.muted }]}>
              Necessary
            </Text>
            <Text style={[styles.purityVal, { color: "#7ea386" }]}>
              {formatSecs(honestStats.necessarySeconds)}
            </Text>
          </View>
          <View style={[styles.purityChip, { backgroundColor: palette.card }]}>
            <Text style={[styles.purityLabel, { color: palette.muted }]}>
              Unnecessary
            </Text>
            <Text style={[styles.purityVal, { color: "#fca5a5" }]}>
              {formatSecs(honestStats.unnecessarySeconds)}
            </Text>
          </View>
          <View style={[styles.purityChip, { backgroundColor: palette.card }]}>
            <Text style={[styles.purityLabel, { color: palette.muted }]}>
              Leaves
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
          <View style={styles.titleRow}>
            <Target size={16} color={palette.accent} />
            <Text style={[styles.panelTitle, { color: palette.text }]}>
              Daily Focus Goal
            </Text>
          </View>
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
              const fill = day.goalMet ? "#7ea386" : palette.accent;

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

      {/* Subject Breakdown Analytics (Web/Windows parity) */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.titleRow}>
          <BookOpen size={16} color={palette.accent} />
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Subject Breakdown
          </Text>
        </View>
        {subjectBreakdown.length === 0 ? (
          <Text style={[styles.panelSubtext, { color: palette.muted }]}>
            Add a subject in Session Intention to track time per subject.
          </Text>
        ) : (
          <View style={{ gap: 10 }}>
            {subjectBreakdown.map((item) => (
              <View key={item.subject} style={{ gap: 5 }}>
                <View style={styles.panelHeader}>
                  <Text
                    style={[styles.subjectName, { color: palette.text }]}
                    numberOfLines={1}
                  >
                    {item.subject}
                  </Text>
                  <Text style={[styles.panelSubtext, { color: palette.muted }]}>
                    {formatHoursMinutes(item.minutes)} · {item.percent}%
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.max(4, item.percent)}%`,
                        backgroundColor: palette.accent,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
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
                width: 72,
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
            placeholder="Subject or note"
            placeholderTextColor={palette.muted}
          />
          <Pressable
            style={[styles.addBtn, { backgroundColor: palette.accent }]}
            onPress={handleManualAdd}
          >
            <Plus size={15} color={palette.accentText} />
            <Text style={[styles.addBtnText, { color: palette.accentText }]}>
              Log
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
          <View style={styles.titleRow}>
            <Trophy size={16} color={palette.accent} />
            <Text style={[styles.panelTitle, { color: palette.text }]}>
              Achievements
            </Text>
          </View>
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
                !a.unlocked && { opacity: 0.45 },
              ]}
            >
              <Award
                size={20}
                color={a.unlocked ? palette.accent : palette.muted}
              />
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

      {/* Session History with Search & Status Filters */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.panelTitle, { color: palette.text }]}>
          Session History ({filteredSessions.length})
        </Text>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.inputBg, borderColor: palette.border },
          ]}
        >
          <Search size={15} color={palette.muted} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder="Search by subject, chapter, or task..."
            placeholderTextColor={palette.muted}
            value={historySearch}
            onChangeText={setHistorySearch}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {(["all", "completed", "manual", "abandoned"] as StatusFilter[]).map(
            (st) => {
              const selected = statusFilter === st;
              return (
                <Pressable
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: selected
                        ? palette.accentSoft
                        : palette.card,
                      borderColor: selected ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { color: selected ? palette.accent : palette.muted },
                    ]}
                  >
                    {st.charAt(0).toUpperCase() + st.slice(1)}
                  </Text>
                </Pressable>
              );
            }
          )}
        </ScrollView>

        {filteredSessions.length === 0 ? (
          <Text style={[styles.panelSubtext, { color: palette.muted }]}>
            No matching sessions found.
          </Text>
        ) : (
          filteredSessions.slice(0, 15).map((s) => (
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
                  {s.chapter ? ` · ${s.chapter}` : ""}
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
                  {s.strictMode ? " · Strict" : ""}
                </Text>
              </View>
              <Text style={[styles.sessionDuration, { color: palette.accent }]}>
                {s.durationMinutes}m
              </Text>
              <Pressable
                style={styles.trashBtn}
                onPress={() => deleteSession(s.id)}
              >
                <Trash2 size={14} color={palette.muted} />
              </Pressable>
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
    paddingVertical: 14,
    alignItems: "center",
    gap: 4,
  },
  statValue: { fontSize: 19, fontFamily: FONTS.bold },
  statLabel: { fontSize: 10, fontFamily: FONTS.bold, letterSpacing: 0.8 },
  panel: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 12 },
  panelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  panelTitle: { fontSize: 15, fontFamily: FONTS.bold },
  panelAccent: { fontSize: 14, fontFamily: FONTS.bold },
  panelSubtext: { fontSize: 12, fontFamily: FONTS.regular },
  subjectName: { fontSize: 13, fontFamily: FONTS.semiBold, flex: 1 },
  purityRow: { flexDirection: "row", gap: 8 },
  purityChip: { flex: 1, borderRadius: 12, padding: 10, alignItems: "center" },
  purityLabel: { fontSize: 10, fontFamily: FONTS.semiBold },
  purityVal: { fontSize: 14, fontFamily: FONTS.bold, marginTop: 4 },
  progressTrack: {
    height: 7,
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
    fontFamily: FONTS.medium,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  addBtnText: { fontFamily: FONTS.bold, fontSize: 13 },
  badgesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badgeCard: {
    width: "31%",
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
    gap: 4,
  },
  badgeTitle: { fontSize: 11, fontFamily: FONTS.bold, textAlign: "center" },
  badgePct: { fontSize: 10, fontFamily: FONTS.medium },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 13,
    fontFamily: FONTS.medium,
  },
  filterRow: { gap: 8 },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterText: { fontSize: 12, fontFamily: FONTS.semiBold },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  sessionTitle: { fontSize: 13, fontFamily: FONTS.semiBold },
  sessionMeta: { fontSize: 11, marginTop: 2, fontFamily: FONTS.regular },
  sessionDuration: { fontSize: 13, fontFamily: FONTS.bold },
  trashBtn: { padding: 4 },
});
