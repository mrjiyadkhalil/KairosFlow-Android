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

export type CanonicalPaletteId =
  | "amber"
  | "sage"
  | "nordic"
  | "lavender"
  | "espresso"
  | "mono";

export interface PaletteDefinition {
  id: CanonicalPaletteId;
  name: string;
  swatch: string;
  dark: PaletteTokens;
  light: PaletteTokens;
}

const PALETTE_ALIAS_MAP: Record<string, CanonicalPaletteId> = {
  amber: "amber",
  "warm-amber": "amber",
  sage: "sage",
  "forest-sage": "sage",
  nordic: "nordic",
  "nordic-blue": "nordic",
  lavender: "lavender",
  "soft-lavender": "lavender",
  espresso: "espresso",
  mono: "mono",
  "monochrome-ink": "mono",
};

export function normalizePaletteId(
  paletteId: ColorPaletteId | string | undefined
): CanonicalPaletteId {
  if (!paletteId) return "amber";
  return PALETTE_ALIAS_MAP[paletteId] || "amber";
}

export const COLOR_PALETTES: PaletteDefinition[] = [
  {
    id: "amber",
    name: "Warm Amber",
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
    id: "sage",
    name: "Forest Sage",
    swatch: "#7ba888",
    dark: {
      bg: "#101512",
      panel: "#18201b",
      card: "#1f2923",
      text: "#e6efe8",
      muted: "#8fa194",
      border: "rgba(226, 236, 228, 0.09)",
      accent: "#7ba888",
      accentSoft: "rgba(123, 168, 136, 0.15)",
      accentText: "#0e1510",
      inputBg: "rgba(230, 239, 232, 0.05)",
    },
    light: {
      bg: "#f3f6f2",
      panel: "#fafcf9",
      card: "#ebf1ea",
      text: "#1b261e",
      muted: "#5f7064",
      border: "rgba(25, 40, 30, 0.09)",
      accent: "#3f6b4e",
      accentSoft: "rgba(63, 107, 78, 0.12)",
      accentText: "#fafcf9",
      inputBg: "#e6eee5",
    },
  },
  {
    id: "nordic",
    name: "Nordic Blue",
    swatch: "#6c98d9",
    dark: {
      bg: "#0f131a",
      panel: "#171d27",
      card: "#1e2633",
      text: "#e8eef7",
      muted: "#8c98ab",
      border: "rgba(226, 234, 245, 0.09)",
      accent: "#6c98d9",
      accentSoft: "rgba(108, 152, 217, 0.15)",
      accentText: "#0d121a",
      inputBg: "rgba(232, 238, 247, 0.05)",
    },
    light: {
      bg: "#f4f6f9",
      panel: "#ffffff",
      card: "#eaeff5",
      text: "#151f2e",
      muted: "#5d6b80",
      border: "rgba(15, 23, 42, 0.09)",
      accent: "#2e5b9a",
      accentSoft: "rgba(46, 91, 154, 0.12)",
      accentText: "#ffffff",
      inputBg: "#e6ecf3",
    },
  },
  {
    id: "lavender",
    name: "Soft Lavender",
    swatch: "#a794d4",
    dark: {
      bg: "#141218",
      panel: "#1e1b24",
      card: "#26222e",
      text: "#ede9f5",
      muted: "#9991a8",
      border: "rgba(235, 230, 245, 0.09)",
      accent: "#a794d4",
      accentSoft: "rgba(167, 148, 212, 0.15)",
      accentText: "#141218",
      inputBg: "rgba(237, 233, 245, 0.05)",
    },
    light: {
      bg: "#f6f4fa",
      panel: "#fcfbfe",
      card: "#eeeaf5",
      text: "#221c30",
      muted: "#6c637d",
      border: "rgba(35, 28, 52, 0.09)",
      accent: "#624e96",
      accentSoft: "rgba(98, 78, 150, 0.12)",
      accentText: "#fcfbfe",
      inputBg: "#eae5f3",
    },
  },
  {
    id: "espresso",
    name: "Espresso",
    swatch: "#d48a6a",
    dark: {
      bg: "#171311",
      panel: "#221c18",
      card: "#2b231e",
      text: "#f2e9df",
      muted: "#a69788",
      border: "rgba(243, 232, 220, 0.09)",
      accent: "#d48a6a",
      accentSoft: "rgba(212, 138, 106, 0.15)",
      accentText: "#171311",
      inputBg: "rgba(242, 233, 223, 0.05)",
    },
    light: {
      bg: "#f6efe7",
      panel: "#fcf8f3",
      card: "#eee4d8",
      text: "#2b211a",
      muted: "#756457",
      border: "rgba(52, 38, 28, 0.09)",
      accent: "#a8583b",
      accentSoft: "rgba(168, 88, 59, 0.12)",
      accentText: "#fcf8f3",
      inputBg: "#e9dfd2",
    },
  },
  {
    id: "mono",
    name: "Monochrome Ink",
    swatch: "#e6e6e2",
    dark: {
      bg: "#111111",
      panel: "#1b1b1b",
      card: "#232323",
      text: "#efefef",
      muted: "#949494",
      border: "rgba(255, 255, 255, 0.1)",
      accent: "#e6e6e2",
      accentSoft: "rgba(230, 230, 226, 0.12)",
      accentText: "#111111",
      inputBg: "rgba(255, 255, 255, 0.06)",
    },
    light: {
      bg: "#f4f3ee",
      panel: "#fbfaf7",
      card: "#eae8e1",
      text: "#191918",
      muted: "#6b6a65",
      border: "rgba(25, 25, 24, 0.1)",
      accent: "#191918",
      accentSoft: "rgba(25, 25, 24, 0.09)",
      accentText: "#fbfaf7",
      inputBg: "#e6e4dc",
    },
  },
];

export function resolvePalette(
  paletteId: ColorPaletteId | undefined,
  theme: "dark" | "light"
): PaletteTokens {
  const canonical = normalizePaletteId(paletteId);
  const found =
    COLOR_PALETTES.find((p) => p.id === canonical) || COLOR_PALETTES[0];
  return theme === "light" ? found.light : found.dark;
}
