import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { PauseCircle, ShieldAlert, X } from "lucide-react-native";
import { COLORS } from "../theme/colors";
import { FONTS } from "../theme/typography";

interface StrictPauseModalProps {
  visible: boolean;
  pausesRemaining: number;
  maxPauses: number;
  onCancel: () => void;
  onConfirmPause: (reason: string) => void;
}

export function StrictPauseModal({
  visible,
  pausesRemaining,
  maxPauses,
  onCancel,
  onConfirmPause,
}: StrictPauseModalProps) {
  const [reason, setReason] = useState("");
  const canPause = pausesRemaining > 0;

  const handleClose = () => {
    setReason("");
    onCancel();
  };

  const handleConfirm = () => {
    if (!canPause) return;
    const trimmed = reason.trim() || "Emergency pause";
    setReason("");
    onConfirmPause(trimmed);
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
              {canPause ? (
                <PauseCircle size={20} color={COLORS.accentWork} />
              ) : (
                <ShieldAlert size={20} color="#fca5a5" />
              )}
              <Text
                style={[
                  styles.title,
                  !canPause && { color: "#fca5a5" },
                ]}
              >
                {canPause ? "Emergency Pause Permission" : "No Pauses Remaining"}
              </Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeBtn}>
              <X size={16} color={COLORS.textMuted} />
            </Pressable>
          </View>

          {canPause ? (
            <>
              <Text style={styles.desc}>
                Strict Mode is active. You have{" "}
                <Text style={styles.bold}>
                  {pausesRemaining} of {maxPauses}
                </Text>{" "}
                emergency pauses left for this session. Pausing will temporarily
                unlock fullscreen focus.
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Reason for pausing (optional)"
                placeholderTextColor={COLORS.textMuted}
                value={reason}
                onChangeText={setReason}
              />

              <View style={styles.actions}>
                <Pressable style={styles.stayBtn} onPress={handleClose}>
                  <Text style={styles.stayText}>Stay Focused</Text>
                </Pressable>
                <Pressable style={styles.pauseBtn} onPress={handleConfirm}>
                  <Text style={styles.pauseText}>Confirm Pause</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.desc}>
                You have already used all{" "}
                <Text style={styles.bold}>{maxPauses}</Text> emergency pauses in
                this Strict Mode session. Keep going until the timer finishes,
                or use Reset to end the session early.
              </Text>

              <Pressable style={styles.stayBtnFull} onPress={handleClose}>
                <Text style={styles.stayText}>Return to Focus</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.78)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 22,
    padding: 20,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  title: { color: COLORS.textMain, fontSize: 17, fontFamily: FONTS.bold },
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
    fontSize: 13.5,
    lineHeight: 20,
    fontFamily: FONTS.regular,
  },
  bold: { color: COLORS.accentWork, fontFamily: FONTS.bold },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.textMain,
    fontSize: 14,
    fontFamily: FONTS.medium,
  },
  actions: { flexDirection: "row", gap: 10 },
  stayBtn: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  stayBtnFull: {
    backgroundColor: COLORS.accentWork,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  stayText: { color: COLORS.textMain, fontFamily: FONTS.bold, fontSize: 13 },
  pauseBtn: {
    flex: 1,
    backgroundColor: COLORS.accentWork,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  pauseText: {
    color: COLORS.textInvert,
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
});
