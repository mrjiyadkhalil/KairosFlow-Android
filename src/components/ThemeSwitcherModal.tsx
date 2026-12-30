import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Check, Moon, Palette, Sun, X } from "lucide-react-native";
import { useKairos } from "../context/KairosContext";
import { COLOR_PALETTES, normalizePaletteId } from "../constants/kairos";
import { FONTS } from "../theme/typography";

interface ThemeSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ThemeSwitcherModal({
  visible,
  onClose,
}: ThemeSwitcherModalProps) {
  const { settings, palette, updateSettings } = useKairos();
  const activePaletteId = normalizePaletteId(settings.colorPalette);
  const isLight = settings.theme === "light";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.card,
            { backgroundColor: palette.panel, borderColor: palette.border },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Palette size={18} color={palette.accent} />
              <Text style={[styles.title, { color: palette.text }]}>
                Theme &amp; Palette
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.card }]}
              accessibilityLabel="Close theme switcher"
            >
              <X size={16} color={palette.muted} />
            </Pressable>
          </View>

          {/* Dark / Light Mode Segmented Switcher */}
          <View
            style={[
              styles.modeRow,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Pressable
              onPress={() => updateSettings({ theme: "dark" })}
              style={[
                styles.modeBtn,
                !isLight && { backgroundColor: palette.accent },
              ]}
            >
              <Moon
                size={15}
                color={!isLight ? palette.accentText : palette.muted}
              />
              <Text
                style={[
                  styles.modeBtnText,
                  { color: !isLight ? palette.accentText : palette.muted },
                ]}
              >
                Dark
              </Text>
            </Pressable>
            <Pressable
              onPress={() => updateSettings({ theme: "light" })}
              style={[
                styles.modeBtn,
                isLight && { backgroundColor: palette.accent },
              ]}
            >
              <Sun
                size={15}
                color={isLight ? palette.accentText : palette.muted}
              />
              <Text
                style={[
                  styles.modeBtnText,
                  { color: isLight ? palette.accentText : palette.muted },
                ]}
              >
                Light
              </Text>
            </Pressable>
          </View>

          {/* Website-Matching 6 Color Palettes */}
          <Text style={[styles.sectionLabel, { color: palette.muted }]}>
            Color Palette
          </Text>
          <View style={styles.grid}>
            {COLOR_PALETTES.map((item) => {
              const selected = activePaletteId === item.id;
              const tokens = isLight ? item.light : item.dark;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => updateSettings({ colorPalette: item.id })}
                  style={[
                    styles.paletteCard,
                    {
                      backgroundColor: palette.card,
                      borderColor: selected ? tokens.accent : palette.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.swatchOuter,
                      {
                        backgroundColor: tokens.bg,
                        borderColor: tokens.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.swatchDot,
                        { backgroundColor: tokens.accent },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.paletteName,
                      { color: selected ? palette.text : palette.muted },
                    ]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  {selected ? (
                    <Check size={14} color={tokens.accent} strokeWidth={2.6} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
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
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 16, fontFamily: FONTS.bold },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modeRow: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  modeBtnText: { fontSize: 13, fontFamily: FONTS.bold },
  sectionLabel: {
    fontSize: 11.5,
    fontFamily: FONTS.semiBold,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: -4,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  paletteCard: {
    width: "48.3%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  swatchOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  paletteName: {
    fontSize: 12.5,
    fontFamily: FONTS.semiBold,
    flex: 1,
  },
});
