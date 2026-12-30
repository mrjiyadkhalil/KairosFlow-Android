import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  AlarmClock,
  BatteryCharging,
  Bell,
  BellOff,
  CheckCircle2,
  ExternalLink,
  Layers,
  Lock,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react-native";
import { useKairos } from "../context/KairosContext";
import { FONTS } from "../theme/typography";
import {
  getPermissionsSnapshot,
  markPermissionsPromptSeen,
  openAppSystemSettings,
  openScreenPinningSettings,
  requestAppPermission,
  type PermissionId,
  type PermissionsSnapshot,
} from "../lib/permissions";

interface PermissionsModalProps {
  visible: boolean;
  onClose: () => void;
  onSnapshotChange?: (snapshot: PermissionsSnapshot) => void;
}

function renderPermissionIcon(id: PermissionId, color: string) {
  switch (id) {
    case "notifications":
      return <Bell size={18} color={color} />;
    case "exactAlarms":
      return <AlarmClock size={18} color={color} />;
    case "batteryOptimization":
      return <BatteryCharging size={18} color={color} />;
    case "alwaysOnTop":
      return <Layers size={18} color={color} />;
    case "dndAccess":
      return <BellOff size={18} color={color} />;
  }
}

export function PermissionsModal({
  visible,
  onClose,
  onSnapshotChange,
}: PermissionsModalProps) {
  const { palette } = useKairos();
  const [snapshot, setSnapshot] = useState<PermissionsSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<PermissionId | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const next = await getPermissionsSnapshot();
      setSnapshot(next);
      onSnapshotChange?.(next);
    } finally {
      setLoading(false);
    }
  }, [onSnapshotChange]);

  useEffect(() => {
    if (!visible) return;
    void refresh();
  }, [visible, refresh]);

  // Re-check permissions immediately when user returns from Android System Settings
  useEffect(() => {
    if (!visible) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void refresh();
      }
    });
    return () => sub.remove();
  }, [visible, refresh]);

  const handleRequest = async (id: PermissionId) => {
    setBusyId(id);
    try {
      await requestAppPermission(id);
      await refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleClose = () => {
    void markPermissionsPromptSeen();
    onClose();
  };

  const allGranted =
    snapshot !== null &&
    snapshot.totalCount > 0 &&
    snapshot.grantedCount === snapshot.totalCount;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.panel, borderColor: palette.border },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <ShieldCheck size={19} color={palette.accent} />
              <Text style={[styles.title, { color: palette.text }]}>
                Unlock Full Focus Features
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={[styles.closeBtn, { backgroundColor: palette.card }]}
              accessibilityLabel="Close permissions dialog"
            >
              <X size={16} color={palette.muted} />
            </Pressable>
          </View>

          <Text style={[styles.subtitle, { color: palette.muted }]}>
            Grant these Android permissions so KairosFlow can deliver exact
            lockscreen alerts, keep running in the background, and silence
            distractions during focus sessions.
          </Text>

          {snapshot ? (
            <View
              style={[
                styles.progressBanner,
                {
                  backgroundColor: allGranted
                    ? "rgba(134, 239, 172, 0.12)"
                    : palette.accentSoft,
                  borderColor: allGranted
                    ? "rgba(134, 239, 172, 0.35)"
                    : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.progressText,
                  { color: allGranted ? "#86efac" : palette.accent },
                ]}
              >
                {allGranted
                  ? "All permissions granted — every feature is unlocked!"
                  : `${snapshot.grantedCount} of ${snapshot.totalCount} permissions enabled`}
              </Text>
              <Pressable onPress={() => void refresh()} style={styles.refreshBtn}>
                {loading ? (
                  <ActivityIndicator size="small" color={palette.accent} />
                ) : (
                  <RefreshCw size={14} color={palette.accent} />
                )}
              </Pressable>
            </View>
          ) : null}

          <ScrollView
            style={styles.list}
            contentContainerStyle={{ gap: 10, paddingBottom: 6 }}
            showsVerticalScrollIndicator={false}
          >
            {(snapshot?.items || []).map((item) => {
              const isGranted = item.status === "granted";
              const isUnavailable = item.status === "unavailable";
              const isBusy = busyId === item.id;
              return (
                <View
                  key={item.id}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: palette.card,
                      borderColor: isGranted
                        ? "rgba(134, 239, 172, 0.3)"
                        : palette.border,
                    },
                  ]}
                >
                  <View style={styles.itemTop}>
                    <View
                      style={[
                        styles.itemIconWrap,
                        {
                          backgroundColor: isGranted
                            ? "rgba(134, 239, 172, 0.15)"
                            : palette.accentSoft,
                        },
                      ]}
                    >
                      {renderPermissionIcon(
                        item.id,
                        isGranted ? "#86efac" : palette.accent
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.itemTitleRow}>
                        <Text style={[styles.itemTitle, { color: palette.text }]}>
                          {item.title}
                        </Text>
                        <View
                          style={[
                            styles.badge,
                            {
                              backgroundColor: isGranted
                                ? "rgba(134, 239, 172, 0.16)"
                                : item.required
                                  ? "rgba(251, 191, 36, 0.16)"
                                  : palette.accentSoft,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.badgeText,
                              {
                                color: isGranted
                                  ? "#86efac"
                                  : item.required
                                    ? "#fbbf24"
                                    : palette.muted,
                              },
                            ]}
                          >
                            {isGranted
                              ? "Granted"
                              : isUnavailable
                                ? "Device Managed"
                                : item.required
                                  ? "Required"
                                  : "Optional"}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[styles.itemFeature, { color: palette.accent }]}
                      >
                        {item.featureUnlocked}
                      </Text>
                      <Text style={[styles.itemDesc, { color: palette.muted }]}>
                        {item.description}
                      </Text>
                    </View>
                  </View>

                  {isGranted ? (
                    <View style={styles.grantedRow}>
                      <CheckCircle2 size={14} color="#86efac" />
                      <Text style={styles.grantedLabel}>Active & Unlocked</Text>
                    </View>
                  ) : (
                    <Pressable
                      style={[
                        styles.allowBtn,
                        { backgroundColor: palette.accent },
                      ]}
                      onPress={() => void handleRequest(item.id)}
                      disabled={isBusy}
                    >
                      {isBusy ? (
                        <ActivityIndicator
                          size="small"
                          color={palette.accentText}
                        />
                      ) : (
                        <Text
                          style={[
                            styles.allowBtnText,
                            { color: palette.accentText },
                          ]}
                        >
                          {item.id === "notifications"
                            ? "Allow Notifications"
                            : "Grant in Android Settings"}
                        </Text>
                      )}
                    </Pressable>
                  )}
                </View>
              );
            })}

            {Platform.OS === "android" ? (
              <View
                style={[
                  styles.itemCard,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <View style={styles.itemTop}>
                  <View
                    style={[
                      styles.itemIconWrap,
                      { backgroundColor: palette.accentSoft },
                    ]}
                  >
                    <Lock size={18} color={palette.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: palette.text }]}>
                      App Pinning (Strict Focus Lock)
                    </Text>
                    <Text style={[styles.itemDesc, { color: palette.muted }]}>
                      To lock KairosFlow fullscreen during Strict Mode, make sure
                      “App pinning” is enabled in Android Security settings.
                    </Text>
                  </View>
                </View>
                <Pressable
                  style={[
                    styles.secondaryBtn,
                    { borderColor: palette.border, backgroundColor: palette.panel },
                  ]}
                  onPress={() => void openScreenPinningSettings()}
                >
                  <ExternalLink size={14} color={palette.text} />
                  <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
                    Open Security Settings
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              style={[
                styles.secondaryBtn,
                { flex: 1, borderColor: palette.border, backgroundColor: palette.card },
              ]}
              onPress={() => void openAppSystemSettings()}
            >
              <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
                App Info
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.primaryFooterBtn,
                { flex: 1.4, backgroundColor: palette.accent },
              ]}
              onPress={handleClose}
            >
              <Text
                style={[
                  styles.primaryFooterBtnText,
                  { color: palette.accentText },
                ]}
              >
                {allGranted ? "Done" : "Continue"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.76)",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    maxHeight: "88%",
    flexShrink: 1,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  title: { fontSize: 17, fontFamily: FONTS.bold },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.regular },
  progressBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  progressText: { fontSize: 12, fontFamily: FONTS.semiBold, flex: 1 },
  refreshBtn: { padding: 4 },
  list: { flexGrow: 0 },
  itemCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    gap: 10,
  },
  itemTop: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  itemIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  itemTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  itemTitle: { fontSize: 14, fontFamily: FONTS.bold, flex: 1 },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 10.5, fontFamily: FONTS.bold },
  itemFeature: { fontSize: 11.5, fontFamily: FONTS.semiBold, marginTop: 2 },
  itemDesc: { fontSize: 12, lineHeight: 17, marginTop: 2, fontFamily: FONTS.regular },
  grantedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 2,
  },
  grantedLabel: { color: "#86efac", fontSize: 12, fontFamily: FONTS.semiBold },
  allowBtn: {
    borderRadius: 11,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  allowBtnText: { fontSize: 13, fontFamily: FONTS.bold },
  footer: { flexDirection: "row", gap: 10, marginTop: 2 },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  secondaryBtnText: { fontSize: 13, fontFamily: FONTS.semiBold },
  primaryFooterBtn: {
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryFooterBtnText: { fontSize: 13.5, fontFamily: FONTS.bold },
});
