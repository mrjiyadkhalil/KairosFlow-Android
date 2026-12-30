import React from "react";
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import {
  Check,
  CheckCircle2,
  Cloud,
  Download,
  Minus,
  Palette,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Volume2,
} from "lucide-react-native";
import { useKairos, type SyncUserIdentity } from "../context/KairosContext";
import { COLOR_PALETTES, normalizePaletteId } from "../constants/kairos";
import {
  requestAppPermission,
  type PermissionsSnapshot,
} from "../lib/permissions";
import { FONTS } from "../theme/typography";

interface SettingsScreenProps {
  syncUser: SyncUserIdentity | null;
  clerkEnabled: boolean;
  onOpenAuth: () => void;
  permissionsSnapshot: PermissionsSnapshot | null;
  onOpenPermissions: () => void;
}

function DurationRow({
  label,
  value,
  step,
  min,
  max,
  unit = "min",
  textColor,
  accentColor,
  cardBg,
  borderColor,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  min: number;
  max: number;
  unit?: string;
  textColor: string;
  accentColor: string;
  cardBg: string;
  borderColor: string;
  onChange: (next: number) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: textColor }]}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable
          style={[styles.stepBtn, { backgroundColor: cardBg, borderColor }]}
          onPress={() => onChange(Math.max(min, value - step))}
        >
          <Minus size={14} color={textColor} />
        </Pressable>
        <Text style={[styles.stepVal, { color: accentColor }]}>
          {value} {unit}
        </Text>
        <Pressable
          style={[styles.stepBtn, { backgroundColor: cardBg, borderColor }]}
          onPress={() => onChange(Math.min(max, value + step))}
        >
          <Plus size={14} color={textColor} />
        </Pressable>
      </View>
    </View>
  );
}

function ToggleRow({
  label,
  description,
  value,
  textColor,
  mutedColor,
  accentColor,
  onValueChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  onValueChange: (val: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={[styles.rowLabel, { color: textColor }]}>{label}</Text>
        {description ? (
          <Text style={[styles.rowDesc, { color: mutedColor }]}>
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: "rgba(152, 147, 138, 0.22)",
          true: accentColor,
        }}
        thumbColor="#ffffff"
      />
    </View>
  );
}

export function SettingsScreen({
  syncUser,
  clerkEnabled,
  onOpenAuth,
  permissionsSnapshot,
  onOpenPermissions,
}: SettingsScreenProps) {
  const {
    settings,
    palette,
    stats,
    sessions,
    tasks,
    updateSettings,
    syncStatus,
    lastSyncedAt,
    triggerCloudSync,
  } = useKairos();

  const handleExportBackup = async () => {
    const payload = JSON.stringify(
      {
        app: "KairosFlow-Android",
        exportedAt: new Date().toISOString(),
        settings,
        stats,
        sessions,
        tasks,
      },
      null,
      2
    );
    await Share.share({
      title: "KairosFlow Backup JSON",
      message: payload,
    });
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Account & Cloud Sync */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.titleRow}>
          <Cloud size={16} color={palette.accent} />
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Account &amp; Cloud Sync
          </Text>
        </View>
        {syncUser ? (
          <View style={{ gap: 10 }}>
            <Text style={[styles.accountName, { color: palette.text }]}>
              {syncUser.displayName}
            </Text>
            {syncUser.email ? (
              <Text style={[styles.rowDesc, { color: palette.muted, marginTop: -6 }]}>
                {syncUser.email}
              </Text>
            ) : null}
            <Text style={[styles.rowDesc, { color: "#86efac" }]}>
              Connected to mrjiyadkhalil.me · {syncStatus.toUpperCase()}
              {lastSyncedAt
                ? ` · ${new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}`
                : ""}
            </Text>
            <View style={styles.accountActions}>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
                onPress={() => void triggerCloudSync()}
              >
                <Text
                  style={[styles.primaryBtnText, { color: palette.accentText }]}
                >
                  Sync Now
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.secondaryBtn,
                  {
                    backgroundColor: palette.card,
                    borderColor: palette.border,
                  },
                ]}
                onPress={onOpenAuth}
              >
                <Text
                  style={[styles.secondaryBtnText, { color: palette.text }]}
                >
                  Manage Account
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Text style={[styles.rowDesc, { color: palette.muted }]}>
              Sign in with Google or Email to sync your Pomodoro stats, tasks,
              and sessions with the Web &amp; Windows app.
            </Text>
            <Pressable
              style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
              onPress={onOpenAuth}
              disabled={!clerkEnabled}
            >
              <Text
                style={[styles.primaryBtnText, { color: palette.accentText }]}
              >
                {clerkEnabled
                  ? "Sign In / Create Account"
                  : "Offline Mode (No Clerk Key)"}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Android Permissions & Feature Access */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.titleRow}>
          {(permissionsSnapshot?.missingCoreCount || 0) > 0 ? (
            <ShieldAlert size={16} color="#fbbf24" />
          ) : (
            <ShieldCheck size={16} color="#86efac" />
          )}
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Permissions &amp; Feature Access
          </Text>
        </View>
        <Text style={[styles.rowDesc, { color: palette.muted }]}>
          {(permissionsSnapshot?.missingCoreCount || 0) > 0
            ? `${permissionsSnapshot?.missingCoreCount} required Android permission(s) missing. Grant them to unlock lockscreen timer alerts, background focus, and distraction blocking.`
            : "All core Android permissions are granted. Notifications, background focus, and strict mode features are unlocked."}
        </Text>
        {permissionsSnapshot ? (
          <View style={styles.permChips}>
            {permissionsSnapshot.items.map((item) => {
              const granted = item.status === "granted";
              return (
                <View
                  key={item.id}
                  style={[
                    styles.permChip,
                    {
                      backgroundColor: granted
                        ? "rgba(134, 239, 172, 0.12)"
                        : "rgba(251, 191, 36, 0.12)",
                      borderColor: granted
                        ? "rgba(134, 239, 172, 0.3)"
                        : "rgba(251, 191, 36, 0.3)",
                    },
                  ]}
                >
                  {granted ? (
                    <CheckCircle2 size={12} color="#86efac" />
                  ) : (
                    <ShieldAlert size={12} color="#fbbf24" />
                  )}
                  <Text
                    style={[
                      styles.permChipText,
                      { color: granted ? "#86efac" : "#fbbf24" },
                    ]}
                  >
                    {item.title}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}
        <Pressable
          style={[
            styles.primaryBtn,
            {
              backgroundColor:
                (permissionsSnapshot?.missingCoreCount || 0) > 0
                  ? palette.accent
                  : palette.card,
              borderWidth: (permissionsSnapshot?.missingCoreCount || 0) > 0 ? 0 : 1,
              borderColor: palette.border,
            },
          ]}
          onPress={onOpenPermissions}
        >
          <Text
            style={[
              styles.primaryBtnText,
              {
                color:
                  (permissionsSnapshot?.missingCoreCount || 0) > 0
                    ? palette.accentText
                    : palette.text,
              },
            ]}
          >
            {(permissionsSnapshot?.missingCoreCount || 0) > 0
              ? "Grant Missing Permissions"
              : "Review Permissions"}
          </Text>
        </Pressable>
      </View>

      {/* Appearance: Dark/Light Mode + Website 6 Color Palettes */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.titleRow}>
          <Palette size={16} color={palette.accent} />
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Appearance &amp; Theme
          </Text>
        </View>
        <ToggleRow
          label="Dark Mode"
          description="Warm Charcoal Dark vs Warm Paper Light"
          value={settings.theme === "dark"}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(dark) =>
            updateSettings({
              theme: dark ? "dark" : "light",
            })
          }
        />
        <Text style={[styles.subSectionLabel, { color: palette.muted }]}>
          Color Palette
        </Text>
        <View style={styles.paletteGrid}>
          {COLOR_PALETTES.map((item) => {
            const selected =
              normalizePaletteId(settings.colorPalette) === item.id;
            const tokens =
              settings.theme === "light" ? item.light : item.dark;
            return (
              <Pressable
                key={item.id}
                onPress={() => updateSettings({ colorPalette: item.id })}
                style={[
                  styles.paletteChip,
                  {
                    backgroundColor: palette.card,
                    borderColor: selected ? tokens.accent : palette.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.swatchOuter,
                    {
                      backgroundColor: tokens.bg,
                      borderColor: tokens.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.swatchDot,
                      { backgroundColor: tokens.accent },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.paletteName,
                    { color: selected ? palette.text : palette.muted },
                  ]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                {selected ? (
                  <Check size={13} color={tokens.accent} strokeWidth={2.6} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Timer Durations */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.titleRow}>
          <Sliders size={16} color={palette.accent} />
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Timer Durations
          </Text>
        </View>
        <DurationRow
          label="Focus Duration"
          value={settings.workDuration}
          step={5}
          min={5}
          max={180}
          textColor={palette.text}
          accentColor={palette.accent}
          cardBg={palette.card}
          borderColor={palette.border}
          onChange={(v) => updateSettings({ workDuration: v })}
        />
        <DurationRow
          label="Short Break"
          value={settings.shortDuration}
          step={1}
          min={1}
          max={30}
          textColor={palette.text}
          accentColor={palette.accent}
          cardBg={palette.card}
          borderColor={palette.border}
          onChange={(v) => updateSettings({ shortDuration: v })}
        />
        <DurationRow
          label="Long Break"
          value={settings.longDuration}
          step={5}
          min={5}
          max={60}
          textColor={palette.text}
          accentColor={palette.accent}
          cardBg={palette.card}
          borderColor={palette.border}
          onChange={(v) => updateSettings({ longDuration: v })}
        />
        <DurationRow
          label="Daily Goal"
          value={settings.dailyGoalMinutes}
          step={15}
          min={15}
          max={600}
          textColor={palette.text}
          accentColor={palette.accent}
          cardBg={palette.card}
          borderColor={palette.border}
          onChange={(v) => updateSettings({ dailyGoalMinutes: v })}
        />
      </View>

      {/* Strict Mode & Distraction Control */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.titleRow}>
          <Shield size={16} color={palette.accent} />
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Strict Mode &amp; Background Focus
          </Text>
        </View>
        <ToggleRow
          label="Auto Fullscreen on Focus"
          description="Enter fullscreen focus when timer starts (portrait by default; rotate to landscape anytime)"
          value={settings.autoZenMode}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => {
            updateSettings({ autoZenMode: v });
            if (v && (permissionsSnapshot?.missingCoreCount || 0) > 0) {
              onOpenPermissions();
            }
          }}
        />
        <ToggleRow
          label="Always on Top (Floating Timer)"
          description="Show a draggable mini timer over other apps when you leave during focus"
          value={settings.alwaysOnTop}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => {
            updateSettings({ alwaysOnTop: v });
            if (v) {
              const overlayDenied = permissionsSnapshot?.items.some(
                (i) => i.id === "alwaysOnTop" && i.status === "denied"
              );
              if (overlayDenied) {
                void requestAppPermission("alwaysOnTop");
              }
            }
          }}
        />
        <ToggleRow
          label="Strict Mode"
          description="Require permission to pause & type END to quit early"
          value={settings.strictMode}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => {
            updateSettings({ strictMode: v });
            if (v && (permissionsSnapshot?.missingCoreCount || 0) > 0) {
              onOpenPermissions();
            }
          }}
        />
        <DurationRow
          label="Emergency Pauses"
          value={settings.strictEmergencyPauses}
          step={1}
          min={0}
          max={5}
          unit="max"
          textColor={palette.text}
          accentColor={palette.accent}
          cardBg={palette.card}
          borderColor={palette.border}
          onChange={(v) => updateSettings({ strictEmergencyPauses: v })}
        />
        <ToggleRow
          label="Auto-Pause on App Leave"
          description="Pause & ask Honest Focus Check-In when switching apps"
          value={settings.tabLeaveBehavior === "auto-pause"}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) =>
            updateSettings({
              tabLeaveBehavior: v ? "auto-pause" : "keep-running",
            })
          }
        />
        <ToggleRow
          label="Completion Notifications"
          description="Exact Android alert even when screen is locked"
          value={settings.notificationsEnabled}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => {
            updateSettings({ notificationsEnabled: v });
            if (v) {
              void requestAppPermission("notifications").then((granted) => {
                const exactMissing = permissionsSnapshot?.items.some(
                  (i) => i.id === "exactAlarms" && i.status === "denied"
                );
                if (!granted || exactMissing) {
                  onOpenPermissions();
                }
              });
            }
          }}
        />
        <ToggleRow
          label="Sound & Vibration"
          value={settings.enableSound}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => updateSettings({ enableSound: v })}
        />
        <ToggleRow
          label="Keep Screen Awake"
          value={settings.keepAwake}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => updateSettings({ keepAwake: v })}
        />
        <ToggleRow
          label="Auto-Start Breaks"
          value={settings.autoStartBreaks}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => updateSettings({ autoStartBreaks: v })}
        />
        <ToggleRow
          label="Auto-Start Next Focus"
          value={settings.autoStartWork}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => updateSettings({ autoStartWork: v })}
        />
        <ToggleRow
          label="Hide Seconds (Zen)"
          value={settings.hideSeconds}
          textColor={palette.text}
          mutedColor={palette.muted}
          accentColor={palette.accent}
          onValueChange={(v) => updateSettings({ hideSeconds: v })}
        />
      </View>

      {/* Ambient Audio & Data Backup */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <View style={styles.titleRow}>
          <Volume2 size={16} color={palette.accent} />
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Ambient Audio &amp; Data Backup
          </Text>
        </View>
        <DurationRow
          label="Ambient Volume"
          value={settings.musicVolume}
          step={10}
          min={10}
          max={100}
          unit="%"
          textColor={palette.text}
          accentColor={palette.accent}
          cardBg={palette.card}
          borderColor={palette.border}
          onChange={(v) => updateSettings({ musicVolume: v })}
        />
        <Pressable
          style={[
            styles.secondaryBtn,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => void handleExportBackup()}
        >
          <Download size={15} color={palette.text} />
          <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
            Export Focus Data Backup (JSON)
          </Text>
        </Pressable>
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
  panel: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 14 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  panelTitle: { fontSize: 15, fontFamily: FONTS.bold },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLabel: { fontSize: 14, fontFamily: FONTS.semiBold },
  rowDesc: { fontSize: 12, marginTop: 2, fontFamily: FONTS.regular },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    fontSize: 14,
    fontFamily: FONTS.bold,
    minWidth: 56,
    textAlign: "center",
  },
  accountName: { fontSize: 15, fontFamily: FONTS.bold },
  accountActions: { flexDirection: "row", gap: 10 },
  primaryBtn: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignItems: "center",
  },
  primaryBtnText: { fontFamily: FONTS.bold, fontSize: 13 },
  secondaryBtn: {
    flexDirection: "row",
    gap: 7,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { fontFamily: FONTS.semiBold, fontSize: 13 },
  subSectionLabel: {
    fontSize: 11.5,
    fontFamily: FONTS.semiBold,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: -4,
  },
  paletteGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  paletteChip: {
    width: "48.5%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  swatchOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchDot: { width: 10, height: 10, borderRadius: 5 },
  paletteName: { fontSize: 12, fontFamily: FONTS.semiBold, flex: 1 },
  permChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  permChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  permChipText: {
    fontSize: 11.5,
    fontFamily: FONTS.semiBold,
  },
});
