import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ShieldAlert, X } from "lucide-react-native";
import { COLORS } from "../theme/colors";
import { FONTS } from "../theme/typography";

interface StrictEndModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirmEnd: () => void;
}

export function StrictEndModal({
  visible,
  onCancel,
  onConfirmEnd,
}: StrictEndModalProps) {
  const [confirmText, setConfirmText] = useState("");
  const canConfirm = confirmText.trim().toUpperCase() === "END";

  const handleClose = () => {
    setConfirmText("");
    onCancel();
  };

  const handleConfirm = () => {
    if (!canConfirm) return;
    setConfirmText("");
    onConfirmEnd();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <ShieldAlert size={20} color="#fca5a5" />
              <Text style={styles.title}>Strict Mode Active</Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeBtn}>
              <X size={16} color={COLORS.textMuted} />
            </Pressable>
          </View>

          <Text style={styles.desc}>
            You are in a locked Strict Mode focus session. To end or reset early,
            type <Text style={styles.bold}>END</Text> below to confirm.
          </Text>

          <TextInput
            style={styles.input}
            placeholder='Type "END" to confirm'
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="characters"
            value={confirmText}
            onChangeText={setConfirmText}
          />

          <View style={styles.actions}>
            <Pressable style={styles.stayBtn} onPress={handleClose}>
              <Text style={styles.stayText}>Stay Focused</Text>
            </Pressable>
            <Pressable
              style={[styles.endBtn, !canConfirm && { opacity: 0.4 }]}
              disabled={!canConfirm}
              onPress={handleConfirm}
            >
              <Text style={styles.endText}>End Session</Text>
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
    backgroundColor: "rgba(0, 0, 0, 0.74)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: "rgba(217, 107, 107, 0.35)",
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { color: "#fca5a5", fontSize: 18, fontFamily: FONTS.bold },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.cardBg,
    alignItems: "center",
    justifyContent: "center",
  },
  desc: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FONTS.regular,
  },
  bold: { color: COLORS.textMain, fontFamily: FONTS.extraBold },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.textMain,
    fontSize: 15,
    fontFamily: FONTS.bold,
  },
  actions: { flexDirection: "row", gap: 10 },
  stayBtn: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  stayText: { color: COLORS.textMain, fontFamily: FONTS.bold, fontSize: 13 },
  endBtn: {
    flex: 1,
    backgroundColor: "#dc2626",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  endText: { color: "#ffffff", fontFamily: FONTS.bold, fontSize: 13 },
});
