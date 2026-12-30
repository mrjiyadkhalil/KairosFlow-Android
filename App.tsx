import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";
import {
  ClerkProvider,
  useAuth,
  useSignIn,
  useUser,
} from "@clerk/clerk-expo";
import { clerkTokenCache } from "./src/lib/clerkTokenCache";
import {
  KairosProvider,
  useKairos,
  type SyncUserIdentity,
} from "./src/context/KairosContext";
import { TimerScreen } from "./src/screens/TimerScreen";
import { StatsScreen } from "./src/screens/StatsScreen";
import { TasksScreen } from "./src/screens/TasksScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { COLORS, getModePalette } from "./src/theme/colors";

type TabId = "timer" | "stats" | "tasks" | "settings";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "timer", label: "Timer", icon: "⏱" },
  { id: "stats", label: "Stats", icon: "📊" },
  { id: "tasks", label: "Tasks", icon: "✓" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "";

function KairosShell({
  syncUser,
  clerkEnabled,
  onSignInWithPassword,
  onSignOut,
}: {
  syncUser: SyncUserIdentity | null;
  clerkEnabled: boolean;
  onSignInWithPassword?: (
    email: string,
    password: string
  ) => Promise<string | null>;
  onSignOut?: () => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<TabId>("timer");
  const { timerMode, timerStatus, syncStatus } = useKairos();
  const palette = getModePalette(timerMode);
  const bg = activeTab === "timer" ? palette.bg : COLORS.bgBase;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={["top", "bottom"]}>
      <StatusBar style="light" />

      {/* Minimal Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View
            style={[styles.brandDot, { backgroundColor: palette.accent }]}
          />
          <Text style={styles.brandTitle}>
            Kairos<Text style={styles.brandLight}>Flow</Text>
          </Text>
        </View>

        <View style={styles.headerBadge}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor:
                  syncStatus === "synced"
                    ? COLORS.accentShort
                    : syncStatus === "syncing"
                      ? COLORS.accentWork
                      : COLORS.textMuted,
              },
            ]}
          />
          <Text style={styles.headerBadgeText}>
            {timerStatus === "running"
              ? "Active"
              : syncUser
                ? syncStatus === "synced"
                  ? "Synced"
                  : "Cloud"
                : "Offline"}
          </Text>
        </View>
      </View>

      {/* Main Screen Area */}
      <View style={styles.body}>
        {activeTab === "timer" && <TimerScreen />}
        {activeTab === "stats" && <StatsScreen />}
        {activeTab === "tasks" && <TasksScreen />}
        {activeTab === "settings" && (
          <SettingsScreen
            syncUser={syncUser}
            clerkEnabled={clerkEnabled}
            onSignInWithPassword={onSignInWithPassword}
            onSignOut={onSignOut}
          />
        )}
      </View>

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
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
                  selected && { color: palette.accent },
                ]}
              >
                {tab.icon}
              </Text>
              <Text
                style={[
                  styles.tabLabel,
                  selected && { color: palette.accent, fontWeight: "700" },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

function ClerkConnectedApp() {
  const { isSignedIn, user } = useUser();
  const { signOut } = useAuth();
  const { signIn, setActive } = useSignIn();

  const syncUser = useMemo<SyncUserIdentity | null>(() => {
    if (!isSignedIn || !user) return null;
    return {
      id: user.id,
      displayName: user.fullName || user.username || "KairosFlow User",
      photoURL: user.imageUrl || "",
    };
  }, [isSignedIn, user]);

  const handleSignInWithPassword = async (
    email: string,
    password: string
  ): Promise<string | null> => {
    if (!signIn || !setActive) return "Auth is still initializing.";
    try {
      const attempt = await signIn.create({
        identifier: email,
        password,
      });
      if (attempt.status === "complete" && attempt.createdSessionId) {
        await setActive({ session: attempt.createdSessionId });
        return null;
      }
      return "Additional verification required. Please check your account settings.";
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not sign in. Check credentials.";
      return msg;
    }
  };

  return (
    <KairosProvider syncUser={syncUser}>
      <KairosShell
        syncUser={syncUser}
        clerkEnabled
        onSignInWithPassword={handleSignInWithPassword}
        onSignOut={async () => {
          await signOut();
        }}
      />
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
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.panelBorder,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.textMain,
    letterSpacing: -0.4,
  },
  brandLight: {
    fontWeight: "400",
    color: COLORS.textMuted,
  },
  headerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  headerBadgeText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: "600",
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: COLORS.panelBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.panelBorder,
    paddingTop: 8,
    paddingBottom: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tabIcon: {
    fontSize: 18,
    color: COLORS.textMuted,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
});
