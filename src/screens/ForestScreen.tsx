import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useKairos } from "../context/KairosContext";
import { FOCUS_TREES, FOREST_LEVELS } from "../constants/kairos";
import { TreeSvg } from "../components/TreeSvg";
import { getLocalDateString } from "../lib/sessionData";
import type { TreeTypeId } from "../types/kairos";

export function ForestScreen() {
  const {
    settings,
    sessions,
    stats,
    palette,
    isStrictLocked,
    updateSettings,
  } = useKairos();

  const [gardenScope, setGardenScope] = useState<"today" | "week">("today");

  const todayKey = getLocalDateString(new Date());
  const weekKeys = useMemo(() => {
    const keys = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      keys.add(getLocalDateString(d));
    }
    return keys;
  }, []);

  // Collect trees from both sessions and daily stats.trees (matching web + Windows)
  const allTrees = useMemo(() => {
    const list: { id: string; date: string; type: TreeTypeId; mins: number }[] = [];
    const seen = new Set<string>();

    for (const [dateKey, dayData] of Object.entries(stats)) {
      if (typeof dayData === "object" && dayData && Array.isArray(dayData.trees)) {
        for (const t of dayData.trees) {
          const id = t.id || `${dateKey}-${t.plantedAt || Math.random()}`;
          if (seen.has(id)) continue;
          seen.add(id);
          list.push({
            id,
            date: dateKey,
            type: (t.type as TreeTypeId) || "oak",
            mins: t.duration || 25,
          });
        }
      }
    }

    for (const s of sessions) {
      if (s.status !== "completed") continue;
      const dateKey = getLocalDateString(s.startedAt || s.endedAt || "");
      if (!dateKey || seen.has(s.id)) continue;
      seen.add(s.id);
      list.push({
        id: s.id,
        date: dateKey,
        type: settings.selectedTreeType || "oak",
        mins: s.durationMinutes || 25,
      });
    }

    return list;
  }, [sessions, stats, settings.selectedTreeType]);

  const gardenTrees = useMemo(
    () =>
      allTrees.filter((t) =>
        gardenScope === "today" ? t.date === todayKey : weekKeys.has(t.date)
      ),
    [allTrees, gardenScope, todayKey, weekKeys]
  );

  const totalTrees = allTrees.length;
  const currentLevel = useMemo(() => {
    let lv: (typeof FOREST_LEVELS)[number] = FOREST_LEVELS[0];
    for (const item of FOREST_LEVELS) {
      if (totalTrees >= item.minTrees) lv = item;
    }
    return lv;
  }, [totalTrees]);

  const nextLevel =
    FOREST_LEVELS.find((l) => l.level === currentLevel.level + 1) || null;
  const levelProgress = nextLevel
    ? Math.min(
        100,
        Math.round(
          ((totalTrees - currentLevel.minTrees) /
            Math.max(1, nextLevel.minTrees - currentLevel.minTrees)) *
            100
        )
      )
    : 100;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Forest Level Banner */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.levelRow}>
          <View>
            <Text style={[styles.levelTitle, { color: palette.text }]}>
              🌲 Level {currentLevel.level} · {currentLevel.name}
            </Text>
            <Text style={[styles.levelSub, { color: palette.muted }]}>
              {totalTrees} trees grown
              {nextLevel
                ? ` · ${nextLevel.minTrees - totalTrees} more to ${nextLevel.name}`
                : " · Max Level!"}
            </Text>
          </View>
          <Text style={[styles.levelPct, { color: palette.accent }]}>
            {levelProgress}%
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${levelProgress}%`, backgroundColor: palette.accent },
            ]}
          />
        </View>
      </View>

      {/* Choose Your Tree Species */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          Choose Your Focus Tree
        </Text>
        <View style={styles.speciesGrid}>
          {FOCUS_TREES.map((tree) => {
            const selected = settings.selectedTreeType === tree.id;
            return (
              <Pressable
                key={tree.id}
                disabled={isStrictLocked}
                onPress={() =>
                  updateSettings({ selectedTreeType: tree.id })
                }
                style={[
                  styles.speciesCard,
                  {
                    backgroundColor: palette.card,
                    borderColor: selected ? palette.accent : palette.border,
                  },
                  selected && { backgroundColor: palette.accentSoft },
                ]}
              >
                <TreeSvg type={tree.id} progress={1} size={68} />
                <Text
                  style={[styles.speciesName, { color: palette.text }]}
                  numberOfLines={1}
                >
                  {tree.name}
                </Text>
                <Text style={[styles.speciesMeta, { color: palette.muted }]}>
                  {tree.recommendedMinutes}m · {tree.tagline.split(" ")[0]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Focus Garden */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.gardenHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Focus Garden
          </Text>
          <View
            style={[
              styles.scopeSwitch,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            {(["today", "week"] as const).map((sc) => (
              <Pressable
                key={sc}
                onPress={() => setGardenScope(sc)}
                style={[
                  styles.scopeBtn,
                  gardenScope === sc && { backgroundColor: palette.accent },
                ]}
              >
                <Text
                  style={[
                    styles.scopeText,
                    { color: palette.muted },
                    gardenScope === sc && {
                      color: palette.accentText,
                      fontWeight: "700",
                    },
                  ]}
                >
                  {sc === "today" ? "Today" : "7 Days"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {gardenTrees.length === 0 ? (
          <Text style={[styles.emptyText, { color: palette.muted }]}>
            No trees planted {gardenScope === "today" ? "today" : "this week"} yet.
            Complete a focus session to grow your first tree!
          </Text>
        ) : (
          <View style={styles.gardenGrid}>
            {gardenTrees.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.gardenTile,
                  {
                    backgroundColor: palette.card,
                    borderColor: palette.border,
                  },
                ]}
              >
                <TreeSvg type={item.type} progress={1} size={58} />
                <Text style={[styles.gardenMins, { color: palette.accent }]}>
                  {item.mins}m
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 16,
  },
  panel: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  levelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  levelTitle: { fontSize: 16, fontWeight: "700" },
  levelSub: { fontSize: 12, marginTop: 2 },
  levelPct: { fontSize: 15, fontWeight: "700" },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(152, 147, 138, 0.18)",
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 4 },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  speciesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  speciesCard: {
    width: "48%",
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    gap: 4,
  },
  speciesName: { fontSize: 13, fontWeight: "700" },
  speciesMeta: { fontSize: 11 },
  gardenHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  scopeSwitch: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 10,
    padding: 3,
  },
  scopeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  scopeText: { fontSize: 11, fontWeight: "600" },
  emptyText: { fontSize: 13, lineHeight: 19 },
  gardenGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  gardenTile: {
    width: "22%",
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 8,
    alignItems: "center",
  },
  gardenMins: { fontSize: 11, fontWeight: "700", marginTop: 2 },
});
