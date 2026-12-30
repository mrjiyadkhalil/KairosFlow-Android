import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../theme/colors";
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
          <Text style={styles.title}>👁 Honest Focus Check-In</Text>
          <Text style={styles.desc}>
            You were away from KairosFlow for{" "}
            <Text style={styles.bold}>{formatted}</Text>. How would you classify
            this interruption?
          </Text>

          <Pressable
            style={[styles.choiceBtn, styles.necessaryBtn]}
            onPress={() => onResolve("necessary")}
          >
            <Text style={styles.choiceTitle}>✓ Necessary</Text>
            <Text style={styles.choiceSub}>
              Study notes, reference docs, or urgent task
            </Text>
          </Pressable>

          <Pressable
            style={[styles.choiceBtn, styles.unnecessaryBtn]}
            onPress={() => onResolve("unnecessary")}
          >
            <Text style={styles.choiceTitle}>⚠ Unnecessary</Text>
            <Text style={styles.choiceSub}>
              Distraction, social media, or context switch
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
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
  title: {
    color: COLORS.textMain,
    fontSize: 18,
    fontWeight: "700",
  },
  desc: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  bold: {
    color: COLORS.accentWork,
    fontWeight: "700",
  },
  choiceBtn: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 4,
  },
  necessaryBtn: {
    backgroundColor: "rgba(126, 163, 134, 0.14)",
    borderColor: "rgba(126, 163, 134, 0.4)",
  },
  unnecessaryBtn: {
    backgroundColor: "rgba(217, 107, 107, 0.14)",
    borderColor: "rgba(217, 107, 107, 0.4)",
  },
  choiceTitle: {
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: "700",
  },
  choiceSub: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
