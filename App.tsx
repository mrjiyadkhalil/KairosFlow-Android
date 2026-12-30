import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ClerkProvider, useUser } from "@clerk/clerk-expo";
import {
  useFonts,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
} from "@expo-google-fonts/outfit";
import {
  BarChart3,
  CheckSquare,
  LogIn,
  Maximize2,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Timer as TimerIcon,
} from "lucide-react-native";
import Svg, { Circle, Path } from "react-native-svg";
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
import { ClerkAuthModal } from "./src/components/AuthModal";
import { AwayReturnModal } from "./src/components/AwayReturnModal";
import { StrictEndModal } from "./src/components/StrictEndModal";
import { StrictPauseModal } from "./src/components/StrictPauseModal";
import { FONTS } from "./src/theme/typography";

type TabId = "timer" | "stats" | "tasks" | "settings";

const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "";

function KairosLogoMark({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth={2} />
      <Path
        d="M12 7V12L15.5 14"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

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
    strictPauseModalOpen,
    setStrictPauseModalOpen,
    emergencyPausesRemaining,
    pauseTimer,
    resetTimer,
    pendingAwayPrompt,
    resolveAwayPrompt,
  } = useKairos();

  const renderTabIcon = (id: TabId, color: string) => {
    const size = 20;
    switch (id) {
      case "timer":
        return <TimerIcon size={size} color={color} strokeWidth={2.1} />;
      case "stats":
        return <BarChart3 size={size} color={color} strokeWidth={2.1} />;
      case "tasks":
        return <CheckSquare size={size} color={color} strokeWidth={2.1} />;
      case "settings":
        return <SettingsIcon size={size} color={color} strokeWidth={2.1} />;
    }
  };

  const tabs: { id: TabId; label: string }[] = [
    { id: "timer", label: "Timer" },
    { id: "stats", label: "Analytics" },
    { id: "tasks", label: "Tasks" },
    { id: "settings", label: "Settings" },
  ];

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.bg }]}
      edges={zenMode ? [] : ["top", "bottom"]}
    >
      <StatusBar
        style={settings.theme === "dark" ? "light" : "dark"}
        hidden={zenMode}
      />

      {/* Header (hidden in Fullscreen Focus Mode) */}
      {!zenMode ? (
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={styles.brandRow}>
            <KairosLogoMark color={palette.accent} />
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
                accessibilityLabel="Enter Fullscreen Focus"
              >
                <Maximize2 size={16} color={palette.muted} />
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
              accessibilityLabel="Toggle theme"
            >
              {settings.theme === "dark" ? (
                <Sun size={16} color={palette.accent} />
              ) : (
                <Moon size={16} color={palette.text} />
              )}
            </Pressable>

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
                {syncUser ? (
                  <Text
                    style={[styles.authBtnText, { color: palette.accent }]}
                  >
                    {(syncUser.displayName || "U").slice(0, 1).toUpperCase()}
                  </Text>
                ) : (
                  <View style={styles.signInRow}>
                    <LogIn size={13} color={palette.accentText} />
                    <Text
                      style={[
                        styles.authBtnText,
                        { color: palette.accentText },
                      ]}
                    >
                      Sign In
                    </Text>
                  </View>
                )}
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Main Screen */}
      <View style={styles.body}>
        {activeTab === "timer" && <TimerScreen />}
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

      {/* Bottom Tab Bar (hidden in Fullscreen Focus Mode) */}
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
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            const color = selected ? palette.accent : palette.muted;
            return (
              <Pressable
                key={tab.id}
                style={styles.tabItem}
                onPress={() => setActiveTab(tab.id)}
              >
                <View
                  style={[
                    styles.tabIconWrap,
                    selected && { backgroundColor: palette.accentSoft },
                  ]}
                >
                  {renderTabIcon(tab.id, color)}
                </View>
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color,
                      fontFamily: selected ? FONTS.bold : FONTS.medium,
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

      <StrictPauseModal
        visible={strictPauseModalOpen}
        pausesRemaining={emergencyPausesRemaining}
        maxPauses={settings.strictEmergencyPauses}
        onCancel={() => setStrictPauseModalOpen(false)}
        onConfirmPause={(reason) => {
          setStrictPauseModalOpen(false);
          void pauseTimer(reason, true);
        }}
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
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
  });

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: "#121210" }} />;
  }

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
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandTitle: {
    fontSize: 20,
    fontFamily: FONTS.extraBold,
    letterSpacing: -0.4,
  },
  brandLight: { fontFamily: FONTS.regular },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  authBtn: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  signInRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  authBtnText: { fontSize: 12, fontFamily: FONTS.bold },
  body: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 7,
    paddingBottom: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tabIconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tabLabel: { fontSize: 10 },
});
