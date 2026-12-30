import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { AlertTriangle, CheckCircle2, Eye } from "lucide-react-native";
import { COLORS } from "../theme/colors";
import { FONTS } from "../theme/typography";
import type { AwayReason } from "../types/kairos";

interface AwayReturnModalProps {
  visible: boolean;
  durationSeconds: number;
  onResolve: (reason: AwayReason) => void;
}

export function AwayReturnModal({
  visible,
  durationSeconds,
  onResolve,
}: AwayReturnModalProps) {
  const formatted =
    durationSeconds >= 60
      ? `${Math.floor(durationSeconds / 60)}m ${durationSeconds % 60}s`
      : `${durationSeconds}s`;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.titleRow}>
            <Eye size={20} color={COLORS.accentWork} />
            <Text style={styles.title}>Honest Focus Check-In</Text>
          </View>
          <Text style={styles.desc}>
            You were away from KairosFlow for{" "}
            <Text style={styles.bold}>{formatted}</Text>. How would you classify
            this interruption?
          </Text>

          <Pressable
            style={[styles.choiceBtn, styles.necessaryBtn]}
            onPress={() => onResolve("necessary")}
          >
            <CheckCircle2 size={20} color="#7ea386" />
            <View style={{ flex: 1 }}>
              <Text style={styles.choiceTitle}>Necessary</Text>
              <Text style={styles.choiceSub}>
                Study notes, reference docs, or urgent task
              </Text>
            </View>
          </Pressable>

          <Pressable
            style={[styles.choiceBtn, styles.unnecessaryBtn]}
            onPress={() => onResolve("unnecessary")}
          >
            <AlertTriangle size={20} color="#fca5a5" />
            <View style={{ flex: 1 }}>
              <Text style={styles.choiceTitle}>Unnecessary</Text>
              <Text style={styles.choiceSub}>
                Distraction, social media, or context switch
              </Text>
            </View>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.74)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { color: COLORS.textMain, fontSize: 18, fontFamily: FONTS.bold },
  desc: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FONTS.regular,
  },
  bold: { color: COLORS.accentWork, fontFamily: FONTS.bold },
  choiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 12,
  },
  necessaryBtn: {
    backgroundColor: "rgba(126, 163, 134, 0.14)",
    borderColor: "rgba(126, 163, 134, 0.4)",
  },
  unnecessaryBtn: {
    backgroundColor: "rgba(217, 107, 107, 0.14)",
    borderColor: "rgba(217, 107, 107, 0.4)",
  },
  choiceTitle: { color: COLORS.textMain, fontSize: 15, fontFamily: FONTS.bold },
  choiceSub: { color: COLORS.textMuted, fontSize: 12, fontFamily: FONTS.regular },
});
