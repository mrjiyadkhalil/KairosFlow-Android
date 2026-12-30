import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ClerkProvider, useUser } from "@clerk/clerk-expo";
import { clerkTokenCache } from "./src/lib/clerkTokenCache";
import {
  KairosProvider,
  useKairos,
  type SyncUserIdentity,
} from "./src/context/KairosContext";
import { TimerScreen } from "./src/screens/TimerScreen";
import { ForestScreen } from "./src/screens/ForestScreen";
import { StatsScreen } from "./src/screens/StatsScreen";
import { TasksScreen } from "./src/screens/TasksScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { ClerkAuthModal } from "./src/components/AuthModal";
import { AwayReturnModal } from "./src/components/AwayReturnModal";
import { StrictEndModal } from "./src/components/StrictEndModal";

type TabId = "timer" | "forest" | "stats" | "tasks" | "settings";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "timer", label: "Timer", icon: "⏱" },
  { id: "forest", label: "Forest", icon: "🌲" },
  { id: "stats", label: "Stats", icon: "📊" },
  { id: "tasks", label: "Tasks", icon: "✓" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "";

function KairosShell({
  syncUser,
  clerkEnabled,
}: {
  syncUser: SyncUserIdentity | null;
  clerkEnabled: boolean;
}) {
  const [activeTab, setActiveTab] = useState<TabId>("timer");
  const [authModalVisible, setAuthModalVisible] = useState(false);

  const {
    settings,
    palette,
    zenMode,
    setZenMode,
    syncStatus,
    lastSyncedAt,
    triggerCloudSync,
    updateSettings,
    strictEndModalOpen,
    setStrictEndModalOpen,
    resetTimer,
    pendingAwayPrompt,
    resolveAwayPrompt,
  } = useKairos();

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.bg }]}
      edges={["top", "bottom"]}
    >
      <StatusBar style={settings.theme === "dark" ? "light" : "dark"} />

      {/* Header (hidden in Zen Mode) */}
      {!zenMode ? (
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={styles.brandRow}>
            <View
              style={[styles.brandDot, { backgroundColor: palette.accent }]}
            />
            <Text style={[styles.brandTitle, { color: palette.text }]}>
              Kairos
              <Text style={[styles.brandLight, { color: palette.muted }]}>
                Flow
              </Text>
            </Text>
          </View>

          <View style={styles.headerActions}>
            {activeTab === "timer" ? (
              <Pressable
                onPress={() => setZenMode(true)}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: palette.panel,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.iconBtnText, { color: palette.muted }]}>
                  ⛶
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() =>
                updateSettings({
                  theme: settings.theme === "dark" ? "light" : "dark",
                })
              }
              style={[
                styles.iconBtn,
                {
                  backgroundColor: palette.panel,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={styles.iconBtnText}>
                {settings.theme === "dark" ? "☀" : "🌙"}
              </Text>
            </Pressable>

            {/* Sign In / Profile Avatar Button */}
            {clerkEnabled ? (
              <Pressable
                onPress={() => setAuthModalVisible(true)}
                style={[
                  styles.authBtn,
                  {
                    backgroundColor: syncUser
                      ? palette.accentSoft
                      : palette.accent,
                    borderColor: palette.accent,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.authBtnText,
                    {
                      color: syncUser ? palette.accent : palette.accentText,
                    },
                  ]}
                >
                  {syncUser
                    ? (syncUser.displayName || "U").slice(0, 1).toUpperCase()
                    : "Sign In"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Main Screen */}
      <View style={styles.body}>
        {activeTab === "timer" && <TimerScreen />}
        {activeTab === "forest" && <ForestScreen />}
        {activeTab === "stats" && <StatsScreen />}
        {activeTab === "tasks" && <TasksScreen />}
        {activeTab === "settings" && (
          <SettingsScreen
            syncUser={syncUser}
            clerkEnabled={clerkEnabled}
            onOpenAuth={() => setAuthModalVisible(true)}
          />
        )}
      </View>

      {/* Bottom Tab Bar (hidden in Zen Mode) */}
      {!zenMode ? (
        <View
          style={[
            styles.tabBar,
            {
              backgroundColor: palette.panel,
              borderTopColor: palette.border,
            },
          ]}
        >
          {TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                style={styles.tabItem}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text
                  style={[
                    styles.tabIcon,
                    { color: selected ? palette.accent : palette.muted },
                  ]}
                >
                  {tab.icon}
                </Text>
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: selected ? palette.accent : palette.muted,
                      fontWeight: selected ? "700" : "600",
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Global Modals */}
      {clerkEnabled ? (
        <ClerkAuthModal
          visible={authModalVisible}
          onClose={() => setAuthModalVisible(false)}
          syncUser={syncUser}
          syncStatus={syncStatus}
          lastSyncedAt={lastSyncedAt}
          onSyncNow={triggerCloudSync}
        />
      ) : null}

      <AwayReturnModal
        visible={Boolean(pendingAwayPrompt)}
        durationSeconds={pendingAwayPrompt?.durationSeconds || 0}
        onResolve={resolveAwayPrompt}
      />

      <StrictEndModal
        visible={strictEndModalOpen}
        onCancel={() => setStrictEndModalOpen(false)}
        onConfirmEnd={() => {
          setStrictEndModalOpen(false);
          void resetTimer(true);
        }}
      />
    </SafeAreaView>
  );
}

function ClerkConnectedApp() {
  const { isSignedIn, user } = useUser();

  const syncUser = useMemo<SyncUserIdentity | null>(() => {
    if (!isSignedIn || !user) return null;
    return {
      id: user.id,
      displayName: user.fullName || user.username || "KairosFlow User",
      photoURL: user.imageUrl || "",
    };
  }, [isSignedIn, user]);

  return (
    <KairosProvider syncUser={syncUser}>
      <KairosShell syncUser={syncUser} clerkEnabled />
    </KairosProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      {CLERK_PUBLISHABLE_KEY ? (
        <ClerkProvider
          publishableKey={CLERK_PUBLISHABLE_KEY}
          tokenCache={clerkTokenCache}
        >
          <ClerkConnectedApp />
        </ClerkProvider>
      ) : (
        <KairosProvider syncUser={null}>
          <KairosShell syncUser={null} clerkEnabled={false} />
        </KairosProvider>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandDot: { width: 10, height: 10, borderRadius: 5 },
  brandTitle: { fontSize: 19, fontWeight: "800", letterSpacing: -0.4 },
  brandLight: { fontWeight: "400" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnText: { fontSize: 15 },
  authBtn: {
    minWidth: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  authBtnText: { fontSize: 12, fontWeight: "700" },
  body: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tabIcon: { fontSize: 17 },
  tabLabel: { fontSize: 10 },
});
