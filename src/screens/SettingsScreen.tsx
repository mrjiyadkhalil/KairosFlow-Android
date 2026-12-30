import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useKairos, type SyncUserIdentity } from "../context/KairosContext";
import { COLORS } from "../theme/colors";
import { isFirebaseConfigured } from "../lib/firebase";

interface SettingsScreenProps {
  syncUser: SyncUserIdentity | null;
  clerkEnabled: boolean;
  onSignInWithPassword?: (email: string, password: string) => Promise<string | null>;
  onSignOut?: () => Promise<void>;
}

function DurationRow({
  label,
  value,
  step,
  min,
  max,
  unit = "min",
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (next: number) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable
          style={styles.stepBtn}
          onPress={() => onChange(Math.max(min, value - step))}
        >
          <Text style={styles.stepBtnText}>−</Text>
        </Pressable>
        <Text style={styles.stepVal}>
          {value} {unit}
        </Text>
        <Pressable
          style={styles.stepBtn}
          onPress={() => onChange(Math.min(max, value + step))}
        >
          <Text style={styles.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ToggleRow({
  label,
  description,
  value,
  onValueChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {description ? (
          <Text style={styles.rowDesc}>{description}</Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: "rgba(234, 230, 223, 0.14)",
          true: "rgba(201, 162, 107, 0.55)",
        }}
        thumbColor={value ? COLORS.accentWork : COLORS.textMuted}
      />
    </View>
  );
}

export function SettingsScreen({
  syncUser,
  clerkEnabled,
  onSignInWithPassword,
  onSignOut,
}: SettingsScreenProps) {
  const { settings, updateSettings, syncStatus, lastSyncedAt, triggerCloudSync } =
    useKairos();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const handleSignIn = async () => {
    if (!onSignInWithPassword || !email.trim() || !password) return;
    setAuthBusy(true);
    setAuthError(null);
    const err = await onSignInWithPassword(email.trim(), password);
    setAuthBusy(false);
    if (err) {
      setAuthError(err);
    } else {
      setPassword("");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Account & Cloud Sync */}
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Cloud Sync (KairosFlow Web)</Text>
        {syncUser ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.accountName}>
              Signed in as {syncUser.displayName}
            </Text>
            <Text style={styles.rowDesc}>
              Sync status: {syncStatus.toUpperCase()}
              {lastSyncedAt
                ? ` · Last synced ${new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}`
                : ""}
            </Text>
            <View style={styles.accountActions}>
              <Pressable
                style={styles.primaryActionBtn}
                onPress={() => void triggerCloudSync()}
              >
                <Text style={styles.primaryActionText}>Sync Now</Text>
              </Pressable>
              {onSignOut ? (
                <Pressable
                  style={styles.secondaryActionBtn}
                  onPress={() => void onSignOut()}
                >
                  <Text style={styles.secondaryActionText}>Sign Out</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : clerkEnabled ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.rowDesc}>
              Sign in with your KairosFlow account to sync focus stats, sessions,
              and tasks with the web app.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Email address"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            {authError ? (
              <Text style={{ color: COLORS.danger, fontSize: 12 }}>
                {authError}
              </Text>
            ) : null}
            <Pressable
              style={styles.primaryActionBtn}
              onPress={() => void handleSignIn()}
              disabled={authBusy}
            >
              <Text style={styles.primaryActionText}>
                {authBusy ? "Signing in..." : "Sign In & Sync"}
              </Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.rowDesc}>
            Running in Offline-First Mode. Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY
            and Firebase keys in .env to enable cloud sync with mrjiyadkhalil.me.
            {isFirebaseConfigured ? "" : " (Firebase keys not set)"}
          </Text>
        )}
      </View>

      {/* Timer Durations */}
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Timer Durations</Text>
        <DurationRow
          label="Focus Duration"
          value={settings.workDuration}
          step={5}
          min={5}
          max={120}
          onChange={(v) => updateSettings({ workDuration: v })}
        />
        <DurationRow
          label="Short Break"
          value={settings.shortDuration}
          step={1}
          min={1}
          max={30}
          onChange={(v) => updateSettings({ shortDuration: v })}
        />
        <DurationRow
          label="Long Break"
          value={settings.longDuration}
          step={5}
          min={5}
          max={60}
          onChange={(v) => updateSettings({ longDuration: v })}
        />
        <DurationRow
          label="Daily Goal"
          value={settings.dailyGoalMinutes}
          step={15}
          min={15}
          max={600}
          onChange={(v) => updateSettings({ dailyGoalMinutes: v })}
        />
      </View>

      {/* Background & Focus Behavior */}
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Background &amp; Focus Behavior</Text>
        <ToggleRow
          label="Completion Notifications"
          description="Exact Android alert even when screen is locked or app is closed"
          value={settings.notificationsEnabled}
          onValueChange={(v) => updateSettings({ notificationsEnabled: v })}
        />
        <ToggleRow
          label="Sound & Vibration"
          description="Haptic feedback and vibration on session completion"
          value={settings.enableSound}
          onValueChange={(v) => updateSettings({ enableSound: v })}
        />
        <ToggleRow
          label="Keep Screen Awake"
          description="Prevent display sleep while timer is running"
          value={settings.keepAwake}
          onValueChange={(v) => updateSettings({ keepAwake: v })}
        />
        <ToggleRow
          label="Auto-Pause on App Leave"
          description="Pause focus & log away event if you switch apps"
          value={settings.tabLeaveBehavior === "auto-pause"}
          onValueChange={(v) =>
            updateSettings({
              tabLeaveBehavior: v ? "auto-pause" : "keep-running",
            })
          }
        />
        <ToggleRow
          label="Auto-Start Breaks"
          value={settings.autoStartBreaks}
          onValueChange={(v) => updateSettings({ autoStartBreaks: v })}
        />
        <ToggleRow
          label="Auto-Start Next Focus"
          value={settings.autoStartWork}
          onValueChange={(v) => updateSettings({ autoStartWork: v })}
        />
        <ToggleRow
          label="Hide Seconds (Zen)"
          description="Show only remaining minutes during focus"
          value={settings.hideSeconds}
          onValueChange={(v) => updateSettings({ hideSeconds: v })}
        />
      </View>

      {/* Ambient Audio */}
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Ambient Audio</Text>
        <DurationRow
          label="Volume"
          value={settings.musicVolume}
          step={10}
          min={10}
          max={100}
          unit="%"
          onChange={(v) => updateSettings({ musicVolume: v })}
        />
        <ToggleRow
          label="Auto-Play on Focus"
          value={settings.musicAutoPlay}
          onValueChange={(v) => updateSettings({ musicAutoPlay: v })}
        />
        <ToggleRow
          label="Auto-Pause on Break"
          value={settings.musicAutoPause}
          onValueChange={(v) => updateSettings({ musicAutoPause: v })}
        />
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
  panel: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 20,
    padding: 16,
    gap: 14,
  },
  panelTitle: {
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLabel: {
    color: COLORS.textMain,
    fontSize: 14,
    fontWeight: "600",
  },
  rowDesc: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: {
    color: COLORS.textMain,
    fontSize: 16,
    fontWeight: "700",
  },
  stepVal: {
    color: COLORS.accentWork,
    fontSize: 14,
    fontWeight: "700",
    minWidth: 56,
    textAlign: "center",
  },
  accountName: {
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: "700",
  },
  accountActions: {
    flexDirection: "row",
    gap: 10,
  },
  primaryActionBtn: {
    backgroundColor: COLORS.accentWork,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignItems: "center",
  },
  primaryActionText: {
    color: COLORS.textInvert,
    fontWeight: "700",
    fontSize: 13,
  },
  secondaryActionBtn: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignItems: "center",
  },
  secondaryActionText: {
    color: COLORS.textMain,
    fontWeight: "600",
    fontSize: 13,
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
});
