import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { COLORS } from "../theme/colors";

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
          <Text style={styles.title}>🛡 Strict Mode Active</Text>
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
    backgroundColor: "rgba(0, 0, 0, 0.72)",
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
  title: {
    color: "#fca5a5",
    fontSize: 18,
    fontWeight: "700",
  },
  desc: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  bold: {
    color: COLORS.textMain,
    fontWeight: "800",
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  stayBtn: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  stayText: {
    color: COLORS.textMain,
    fontWeight: "700",
    fontSize: 13,
  },
  endBtn: {
    flex: 1,
    backgroundColor: "#dc2626",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  endText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
});
