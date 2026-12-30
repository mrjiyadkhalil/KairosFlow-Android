import type { TimerMode } from "../types/kairos";

export const COLORS = {
  bgBase: "#121210",
  bgPure: "#050505",
  bgShort: "#111412",
  bgLong: "#141210",
  panelBg: "#1b1a17",
  panelBorder: "rgba(234, 230, 223, 0.09)",
  cardBg: "#22211d",
  cardBorder: "rgba(234, 230, 223, 0.075)",
  inputBg: "rgba(234, 230, 223, 0.045)",
  inputBorder: "rgba(234, 230, 223, 0.12)",
  btnSecondaryBg: "rgba(234, 230, 223, 0.06)",
  textMain: "#eae6df",
  textMuted: "#98938a",
  textInvert: "#121210",
  accentWork: "#c9a26b",
  accentShort: "#7ea386",
  accentLong: "#c98863",
  danger: "#d96b6b",
  success: "#7ea386",
  warning: "#d4a853",
} as const;

export function getModePalette(mode: TimerMode) {
  switch (mode) {
    case "short":
      return {
        bg: COLORS.bgShort,
        accent: COLORS.accentShort,
        accentSoft: "rgba(126, 163, 134, 0.14)",
        label: "SHORT BREAK",
      };
    case "long":
      return {
        bg: COLORS.bgLong,
        accent: COLORS.accentLong,
        accentSoft: "rgba(201, 136, 99, 0.14)",
        label: "LONG BREAK",
      };
    case "work":
    default:
      return {
        bg: COLORS.bgBase,
        accent: COLORS.accentWork,
        accentSoft: "rgba(201, 162, 107, 0.14)",
        label: "FOCUS",
      };
  }
}
