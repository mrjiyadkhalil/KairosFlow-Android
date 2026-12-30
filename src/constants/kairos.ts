import type { ColorPaletteId, TreeTypeId } from "../types/kairos";

export interface TimerPreset {
  id: string;
  label: string;
  work: number;
  shortBreak: number;
  longBreak: number;
}

export const TIMER_PRESETS: TimerPreset[] = [
  { id: "5-1-5", label: "5 / 1 / 5", work: 5, shortBreak: 1, longBreak: 5 },
  { id: "25-5-15", label: "25 / 5 / 15", work: 25, shortBreak: 5, longBreak: 15 },
  { id: "30-5-15", label: "30 / 5 / 15", work: 30, shortBreak: 5, longBreak: 15 },
  { id: "40-10-20", label: "40 / 10 / 20", work: 40, shortBreak: 10, longBreak: 20 },
  { id: "50-10-20", label: "50 / 10 / 20", work: 50, shortBreak: 10, longBreak: 20 },
  { id: "60-10-25", label: "60 / 10 / 25", work: 60, shortBreak: 10, longBreak: 25 },
  { id: "90-15-30", label: "90 / 15 / 30", work: 90, shortBreak: 15, longBreak: 30 },
  { id: "120-20-30", label: "120 / 20 / 30", work: 120, shortBreak: 20, longBreak: 30 },
];

export interface TreeDefinition {
  id: TreeTypeId;
  name: string;
  recommendedMinutes: number;
  tagline: string;
  accentColor: string;
}

export const FOCUS_TREES: TreeDefinition[] = [
  {
    id: "oak",
    name: "Oak Tree",
    recommendedMinutes: 25,
    tagline: "Steady classic Pomodoro focus",
    accentColor: "#4ade80",
  },
  {
    id: "sakura",
    name: "Sakura Blossom",
    recommendedMinutes: 40,
    tagline: "Calm spring mindfulness & flow",
    accentColor: "#f472b6",
  },
  {
    id: "pine",
    name: "Pine Tree",
    recommendedMinutes: 50,
    tagline: "Evergreen deep-work endurance",
    accentColor: "#34d399",
  },
  {
    id: "maple",
    name: "Maple Tree",
    recommendedMinutes: 60,
    tagline: "Rich autumn hour of mastery",
    accentColor: "#fb923c",
  },
  {
    id: "bonsai",
    name: "Bonsai Tree",
    recommendedMinutes: 15,
    tagline: "Intentional micro-sprint craft",
    accentColor: "#a3e635",
  },
];

export const FOREST_LEVELS = [
  { level: 1, name: "Quiet Clearing", minTrees: 0 },
  { level: 2, name: "Morning Grove", minTrees: 3 },
  { level: 3, name: "Sunlit Glade", minTrees: 8 },
  { level: 4, name: "Whispering Woods", minTrees: 18 },
  { level: 5, name: "Ancient Sanctuary", minTrees: 35 },
  { level: 6, name: "Eternal Canopy", minTrees: 60 },
  { level: 7, name: "Zen Master Forest", minTrees: 100 },
] as const;

export interface PaletteTokens {
  bg: string;
  panel: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  inputBg: string;
}

export interface PaletteDefinition {
  id: ColorPaletteId;
  name: string;
  swatch: string;
  dark: PaletteTokens;
  light: PaletteTokens;
}

export const COLOR_PALETTES: PaletteDefinition[] = [
  {
    id: "warm-amber",
    name: "Zen Charcoal",
    swatch: "#c9a26b",
    dark: {
      bg: "#121210",
      panel: "#1b1a17",
      card: "#22211d",
      text: "#eae6df",
      muted: "#98938a",
      border: "rgba(234, 230, 223, 0.09)",
      accent: "#c9a26b",
      accentSoft: "rgba(201, 162, 107, 0.14)",
      accentText: "#121210",
      inputBg: "rgba(234, 230, 223, 0.045)",
    },
    light: {
      bg: "#f6f3ec",
      panel: "#fcfaf5",
      card: "#f1ede3",
      text: "#1f1e1b",
      muted: "#6e6a61",
      border: "rgba(31, 30, 27, 0.1)",
      accent: "#52735b",
      accentSoft: "rgba(82, 115, 91, 0.12)",
      accentText: "#fcfaf5",
      inputBg: "#ede8dc",
    },
  },
  {
    id: "forest-sage",
    name: "Forest Sage",
    swatch: "#34d399",
    dark: {
      bg: "#0b100e",
      panel: "#121916",
      card: "#18221e",
      text: "#edf6f1",
      muted: "#92a89d",
      border: "rgba(52, 211, 153, 0.14)",
      accent: "#34d399",
      accentSoft: "rgba(52, 211, 153, 0.14)",
      accentText: "#062016",
      inputBg: "rgba(237, 246, 241, 0.05)",
    },
    light: {
      bg: "#f4f9f6",
      panel: "#ffffff",
      card: "#e8f2ec",
      text: "#12221b",
      muted: "#536d60",
      border: "rgba(16, 125, 86, 0.15)",
      accent: "#059669",
      accentSoft: "rgba(5, 150, 105, 0.12)",
      accentText: "#ffffff",
      inputBg: "#e8f2ec",
    },
  },
  {
    id: "nordic-blue",
    name: "Nordic Blue",
    swatch: "#60a5fa",
    dark: {
      bg: "#0b0e14",
      panel: "#111621",
      card: "#171e2d",
      text: "#edf2fa",
      muted: "#8f9eb8",
      border: "rgba(96, 165, 250, 0.15)",
      accent: "#60a5fa",
      accentSoft: "rgba(96, 165, 250, 0.14)",
      accentText: "#091526",
      inputBg: "rgba(237, 242, 250, 0.05)",
    },
    light: {
      bg: "#f4f7fc",
      panel: "#ffffff",
      card: "#e9eff8",
      text: "#131d2e",
      muted: "#566782",
      border: "rgba(59, 130, 246, 0.16)",
      accent: "#2563eb",
      accentSoft: "rgba(37, 99, 235, 0.11)",
      accentText: "#ffffff",
      inputBg: "#e9eff8",
    },
  },
  {
    id: "soft-lavender",
    name: "Soft Lavender",
    swatch: "#c084fc",
    dark: {
      bg: "#0e0b14",
      panel: "#161220",
      card: "#1f192d",
      text: "#f5f1fa",
      muted: "#a295b8",
      border: "rgba(192, 132, 252, 0.15)",
      accent: "#c084fc",
      accentSoft: "rgba(192, 132, 252, 0.14)",
      accentText: "#1a0b29",
      inputBg: "rgba(245, 241, 250, 0.05)",
    },
    light: {
      bg: "#f9f6fc",
      panel: "#ffffff",
      card: "#efe9f7",
      text: "#1f152c",
      muted: "#68587d",
      border: "rgba(147, 51, 234, 0.15)",
      accent: "#9333ea",
      accentSoft: "rgba(147, 51, 234, 0.11)",
      accentText: "#ffffff",
      inputBg: "#efe9f7",
    },
  },
  {
    id: "espresso",
    name: "Espresso",
    swatch: "#d6a276",
    dark: {
      bg: "#120e0c",
      panel: "#1b1512",
      card: "#241c18",
      text: "#f5ede6",
      muted: "#aa988a",
      border: "rgba(214, 162, 118, 0.16)",
      accent: "#d6a276",
      accentSoft: "rgba(214, 162, 118, 0.15)",
      accentText: "#1d130c",
      inputBg: "rgba(245, 237, 230, 0.05)",
    },
    light: {
      bg: "#faf6f2",
      panel: "#ffffff",
      card: "#f0e7df",
      text: "#241913",
      muted: "#6e5c4f",
      border: "rgba(145, 97, 63, 0.18)",
      accent: "#9a5b32",
      accentSoft: "rgba(154, 91, 50, 0.12)",
      accentText: "#ffffff",
      inputBg: "#f0e7df",
    },
  },
  {
    id: "monochrome-ink",
    name: "Monochrome",
    swatch: "#e5e5e5",
    dark: {
      bg: "#050505",
      panel: "#121212",
      card: "#1b1b1b",
      text: "#f5f5f5",
      muted: "#999999",
      border: "rgba(255, 255, 255, 0.12)",
      accent: "#f5f5f5",
      accentSoft: "rgba(255, 255, 255, 0.12)",
      accentText: "#050505",
      inputBg: "rgba(255, 255, 255, 0.06)",
    },
    light: {
      bg: "#fafafa",
      panel: "#ffffff",
      card: "#efefef",
      text: "#111111",
      muted: "#666666",
      border: "rgba(0, 0, 0, 0.12)",
      accent: "#171717",
      accentSoft: "rgba(0, 0, 0, 0.08)",
      accentText: "#ffffff",
      inputBg: "#efefef",
    },
  },
];

export function resolvePalette(
  paletteId: ColorPaletteId | undefined,
  theme: "dark" | "light"
): PaletteTokens {
  const found =
    COLOR_PALETTES.find((p) => p.id === paletteId) || COLOR_PALETTES[0];
  return theme === "light" ? found.light : found.dark;
}
