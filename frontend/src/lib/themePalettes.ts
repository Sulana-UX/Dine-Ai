export type ThemeKey =
  | "SUNSET_ORANGE"
  | "MIDNIGHT_SAPPHIRE"
  | "MYSTIC_AMETHYST"
  | "CRIMSON_RUBY"
  | "PEARL_CHAMPAGNE"
  | "EMERALD_JADE"
  | "RIVIERA_CYAN"
  | "ROSE_QUARTZ"
  | "GOLDEN_CHAMPAGNE";

export interface ThemePalette {
  id:           ThemeKey;
  name:         string;
  tagline:      string;
  description:  string;
  emoji:        string;
  isLight:      boolean;
  
  // Hex Colors
  primary:      string;
  secondary:    string;
  accent:       string;
  lightBg:      string;
  badgeBorder:  string;
  glowColor:    string;
  textColor:    string;
  
  // Contrast & Typography Tokens
  headingColor: string;
  subtextColor: string;
  mutedColor:   string;

  // Ambient Background & Atmosphere Tokens
  bodyBg:       string;
  ambientTop:   string;
  ambientMid:   string;
  cardBg:       string;
  cardBgActive: string;
  cardBorder:   string;
  headerBg:     string;
  stickyBarBg:  string;
  logoRing:     string;
  pillBg:       string;
  pillColor:    string;

  // CSS Classes / Gradients
  btnGradient:  string;
  activePill:   string;
  tagGradient:  string;
  heroGlow:     string;
}

export const THEME_PALETTES: Record<ThemeKey, ThemePalette> = {
  // ── 🌙 DARK LUXURY THEMES ──────────────────────────────────────────────────
  SUNSET_ORANGE: {
    id:           "SUNSET_ORANGE",
    name:         "Aura Sunset Amber",
    tagline:      "Signature Dark Obsidian & Warm Honey",
    description:  "Classic warm honey amber, obsidian backdrop, and radiant sunset glow. The signature Aura look.",
    emoji:        "🌅",
    isLight:      false,
    primary:      "#f97316",
    secondary:    "#ea580c",
    accent:       "#f59e0b",
    lightBg:      "rgba(249, 115, 22, 0.12)",
    badgeBorder:  "rgba(251, 191, 36, 0.35)",
    glowColor:    "rgba(249, 115, 22, 0.40)",
    textColor:    "#fbbf24",
    headingColor: "rgba(255, 255, 255, 0.96)",
    subtextColor: "rgba(255, 255, 255, 0.65)",
    mutedColor:   "rgba(255, 255, 255, 0.35)",
    bodyBg:       "#0a0806",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(249, 115, 22, 0.20) 0%, rgba(245, 158, 11, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(234, 88, 12, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(245, 158, 11, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(22, 18, 14, 0.95) 0%, rgba(10, 8, 6, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(32, 22, 15, 0.98) 0%, rgba(14, 10, 7, 0.98) 100%)",
    cardBorder:   "rgba(255, 255, 255, 0.08)",
    headerBg:     "rgba(10, 8, 6, 0.95)",
    stickyBarBg:  "rgba(10, 8, 6, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(249,115,22,0.85), rgba(251,191,36,0.55), rgba(180,83,9,0.30))",
    pillBg:       "rgba(255, 255, 255, 0.04)",
    pillColor:    "rgba(255, 255, 255, 0.40)",
    btnGradient:  "from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-500",
    activePill:   "from-amber-600 to-orange-500",
    tagGradient:  "linear-gradient(90deg, rgba(120,53,15,0.92), rgba(217,119,6,0.85))",
    heroGlow:     "rgba(251, 191, 36, 0.70)",
  },

  MIDNIGHT_SAPPHIRE: {
    id:           "MIDNIGHT_SAPPHIRE",
    name:         "Midnight Sapphire & Cobalt",
    tagline:      "Deep Oceanic Indigo & Electric Blues",
    description:  "Deep oceanic indigo and electric cobalt blues for modern rooftop cocktail bars and lounges.",
    emoji:        "✨",
    isLight:      false,
    primary:      "#3b82f6",
    secondary:    "#2563eb",
    accent:       "#60a5fa",
    lightBg:      "rgba(59, 130, 246, 0.12)",
    badgeBorder:  "rgba(96, 165, 250, 0.35)",
    glowColor:    "rgba(59, 130, 246, 0.40)",
    textColor:    "#93c5fd",
    headingColor: "rgba(255, 255, 255, 0.96)",
    subtextColor: "rgba(255, 255, 255, 0.65)",
    mutedColor:   "rgba(255, 255, 255, 0.35)",
    bodyBg:       "#04060c",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(59, 130, 246, 0.20) 0%, rgba(37, 99, 235, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(37, 99, 235, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(59, 130, 246, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(8, 14, 26, 0.95) 0%, rgba(4, 7, 14, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(12, 22, 38, 0.98) 0%, rgba(5, 9, 18, 0.98) 100%)",
    cardBorder:   "rgba(255, 255, 255, 0.08)",
    headerBg:     "rgba(4, 6, 12, 0.95)",
    stickyBarBg:  "rgba(4, 6, 12, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(59,130,246,0.85), rgba(96,165,250,0.55), rgba(30,58,138,0.30))",
    pillBg:       "rgba(255, 255, 255, 0.04)",
    pillColor:    "rgba(255, 255, 255, 0.40)",
    btnGradient:  "from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-500",
    activePill:   "from-blue-600 to-indigo-500",
    tagGradient:  "linear-gradient(90deg, rgba(30,58,138,0.92), rgba(37,99,235,0.85))",
    heroGlow:     "rgba(96, 165, 250, 0.70)",
  },

  MYSTIC_AMETHYST: {
    id:           "MYSTIC_AMETHYST",
    name:         "Mystic Amethyst & Violet",
    tagline:      "Chic Nightlife & Hypnotic Violet",
    description:  "Hypnotic royal violet and neon amethyst for chic speakeasies and mood-lit lounges.",
    emoji:        "🔮",
    isLight:      false,
    primary:      "#8b5cf6",
    secondary:    "#7c3aed",
    accent:       "#a78bfa",
    lightBg:      "rgba(139, 92, 246, 0.12)",
    badgeBorder:  "rgba(167, 139, 250, 0.35)",
    glowColor:    "rgba(139, 92, 246, 0.40)",
    textColor:    "#c4b5fd",
    headingColor: "rgba(255, 255, 255, 0.96)",
    subtextColor: "rgba(255, 255, 255, 0.65)",
    mutedColor:   "rgba(255, 255, 255, 0.35)",
    bodyBg:       "#07050d",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(139, 92, 246, 0.20) 0%, rgba(124, 58, 237, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(124, 58, 237, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(139, 92, 246, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(18, 12, 28, 0.95) 0%, rgba(8, 5, 14, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(28, 16, 42, 0.98) 0%, rgba(11, 7, 18, 0.98) 100%)",
    cardBorder:   "rgba(255, 255, 255, 0.08)",
    headerBg:     "rgba(7, 5, 13, 0.95)",
    stickyBarBg:  "rgba(7, 5, 13, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(139,92,246,0.85), rgba(167,139,250,0.55), rgba(76,29,149,0.30))",
    pillBg:       "rgba(255, 255, 255, 0.04)",
    pillColor:    "rgba(255, 255, 255, 0.40)",
    btnGradient:  "from-violet-600 to-purple-500 hover:from-violet-500 hover:to-purple-500",
    activePill:   "from-violet-600 to-purple-500",
    tagGradient:  "linear-gradient(90deg, rgba(76,29,149,0.92), rgba(124,58,237,0.85))",
    heroGlow:     "rgba(167, 139, 250, 0.70)",
  },

  CRIMSON_RUBY: {
    id:           "CRIMSON_RUBY",
    name:         "Crimson Ruby & Velvet",
    tagline:      "Romantic Candlelit Steakhouse & Rose",
    description:  "Rich burgundy velvet and radiant ruby reflections. Ideal for steaks, wine & candlelit evenings.",
    emoji:        "🍷",
    isLight:      false,
    primary:      "#e11d48",
    secondary:    "#be123c",
    accent:       "#f43f5e",
    lightBg:      "rgba(225, 29, 72, 0.12)",
    badgeBorder:  "rgba(244, 63, 94, 0.35)",
    glowColor:    "rgba(225, 29, 72, 0.40)",
    textColor:    "#fda4af",
    headingColor: "rgba(255, 255, 255, 0.96)",
    subtextColor: "rgba(255, 255, 255, 0.65)",
    mutedColor:   "rgba(255, 255, 255, 0.35)",
    bodyBg:       "#0a0406",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(225, 29, 72, 0.20) 0%, rgba(190, 18, 60, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(190, 18, 60, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(225, 29, 72, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(24, 10, 14, 0.95) 0%, rgba(12, 4, 7, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(34, 12, 19, 0.98) 0%, rgba(16, 5, 9, 0.98) 100%)",
    cardBorder:   "rgba(255, 255, 255, 0.08)",
    headerBg:     "rgba(10, 4, 6, 0.95)",
    stickyBarBg:  "rgba(10, 4, 6, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(225,29,72,0.85), rgba(244,63,94,0.55), rgba(136,19,55,0.30))",
    pillBg:       "rgba(255, 255, 255, 0.04)",
    pillColor:    "rgba(255, 255, 255, 0.40)",
    btnGradient:  "from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-500",
    activePill:   "from-rose-600 to-red-500",
    tagGradient:  "linear-gradient(90deg, rgba(136,19,55,0.92), rgba(190,18,60,0.85))",
    heroGlow:     "rgba(244, 63, 94, 0.70)",
  },

  // ── ☀️ LIGHT LUXURY THEMES ──────────────────────────────────────────────────
  PEARL_CHAMPAGNE: {
    id:           "PEARL_CHAMPAGNE",
    name:         "Porcelain White & Imperial Gold",
    tagline:      "Pristine White Michelin & Champagne Gold",
    description:  "Pristine porcelain white background, warm imperial gold accents, and sharp contrast typography for high-end Michelin dining.",
    emoji:        "👑",
    isLight:      true,
    primary:      "#d97706",
    secondary:    "#b45309",
    accent:       "#f59e0b",
    lightBg:      "rgba(217, 119, 6, 0.10)",
    badgeBorder:  "rgba(217, 119, 6, 0.35)",
    glowColor:    "rgba(217, 119, 6, 0.28)",
    textColor:    "#b45309",
    headingColor: "#1c1917",
    subtextColor: "rgba(28, 25, 23, 0.72)",
    mutedColor:   "rgba(28, 25, 23, 0.45)",
    bodyBg:       "#fbfaf8",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(217, 119, 6, 0.14) 0%, rgba(245, 158, 11, 0.05) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(251, 191, 36, 0.08) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(217, 119, 6, 0.05) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, #ffffff 0%, #fdfbf7 100%)",
    cardBgActive: "linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)",
    cardBorder:   "rgba(217, 119, 6, 0.18)",
    headerBg:     "rgba(255, 255, 255, 0.94)",
    stickyBarBg:  "rgba(255, 255, 255, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(217,119,6,0.85), rgba(245,158,11,0.65), rgba(180,83,9,0.35))",
    pillBg:       "rgba(0, 0, 0, 0.04)",
    pillColor:    "rgba(28, 25, 23, 0.65)",
    btnGradient:  "from-amber-600 via-orange-500 to-amber-600 hover:from-amber-500 hover:to-orange-500",
    activePill:   "from-amber-600 to-orange-500",
    tagGradient:  "linear-gradient(90deg, rgba(217,119,6,0.92), rgba(245,158,11,0.85))",
    heroGlow:     "rgba(217, 119, 6, 0.60)",
  },

  EMERALD_JADE: {
    id:           "EMERALD_JADE",
    name:         "Matcha Garden & Emerald Jade",
    tagline:      "Botanical Pure White & Fresh Jade",
    description:  "Crisp organic pure white, fresh matcha botanicals, and deep forest typography for modern cafes and organic dining.",
    emoji:        "🌿",
    isLight:      true,
    primary:      "#059669",
    secondary:    "#047857",
    accent:       "#10b981",
    lightBg:      "rgba(5, 150, 105, 0.10)",
    badgeBorder:  "rgba(5, 150, 105, 0.35)",
    glowColor:    "rgba(5, 150, 105, 0.28)",
    textColor:    "#047857",
    headingColor: "#064e3b",
    subtextColor: "rgba(6, 78, 59, 0.72)",
    mutedColor:   "rgba(6, 78, 59, 0.45)",
    bodyBg:       "#f6fbf9",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(16, 185, 129, 0.14) 0%, rgba(5, 150, 105, 0.05) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(52, 211, 153, 0.08) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(5, 150, 105, 0.05) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%)",
    cardBgActive: "linear-gradient(180deg, #ecfdf5 0%, #d1fae5 100%)",
    cardBorder:   "rgba(5, 150, 105, 0.18)",
    headerBg:     "rgba(255, 255, 255, 0.94)",
    stickyBarBg:  "rgba(255, 255, 255, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(5,150,105,0.85), rgba(16,185,129,0.65), rgba(4,120,87,0.35))",
    pillBg:       "rgba(0, 0, 0, 0.04)",
    pillColor:    "rgba(6, 78, 59, 0.65)",
    btnGradient:  "from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-500",
    activePill:   "from-emerald-600 to-teal-500",
    tagGradient:  "linear-gradient(90deg, rgba(5,150,105,0.92), rgba(16,185,129,0.85))",
    heroGlow:     "rgba(16, 185, 129, 0.60)",
  },

  RIVIERA_CYAN: {
    id:           "RIVIERA_CYAN",
    name:         "Riviera White & Coastal Azure",
    tagline:      "Crisp Coastal White & Sea Breeze Azure",
    description:  "Luminous Mediterranean white and vibrant cyan azure for seafood restaurants, coastal bars and brunch spots.",
    emoji:        "🌊",
    isLight:      true,
    primary:      "#0284c7",
    secondary:    "#0369a1",
    accent:       "#38bdf8",
    lightBg:      "rgba(2, 132, 199, 0.10)",
    badgeBorder:  "rgba(2, 132, 199, 0.35)",
    glowColor:    "rgba(2, 132, 199, 0.28)",
    textColor:    "#0369a1",
    headingColor: "#0c4a6e",
    subtextColor: "rgba(12, 74, 110, 0.72)",
    mutedColor:   "rgba(12, 74, 110, 0.45)",
    bodyBg:       "#f6f9fc",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(2, 132, 199, 0.14) 0%, rgba(56, 189, 248, 0.05) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(56, 189, 248, 0.08) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(2, 132, 199, 0.05) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, #ffffff 0%, #f0f9ff 100%)",
    cardBgActive: "linear-gradient(180deg, #e0f2fe 0%, #bae6fd 100%)",
    cardBorder:   "rgba(2, 132, 199, 0.18)",
    headerBg:     "rgba(255, 255, 255, 0.94)",
    stickyBarBg:  "rgba(255, 255, 255, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(2,132,199,0.85), rgba(56,189,248,0.65), rgba(3,105,161,0.35))",
    pillBg:       "rgba(0, 0, 0, 0.04)",
    pillColor:    "rgba(12, 74, 110, 0.65)",
    btnGradient:  "from-sky-600 to-blue-500 hover:from-sky-500 hover:to-blue-500",
    activePill:   "from-sky-600 to-blue-500",
    tagGradient:  "linear-gradient(90deg, rgba(2,132,199,0.92), rgba(56,189,248,0.85))",
    heroGlow:     "rgba(2, 132, 199, 0.60)",
  },

  ROSE_QUARTZ: {
    id:           "ROSE_QUARTZ",
    name:         "Rose Quartz & Parisian Blossom",
    tagline:      "Soft Blush Porcelain & Radiant Rose",
    description:  "Elegant blush porcelain white, rose velvet accents, and dark berry typography for French bistros and patisseries.",
    emoji:        "🌸",
    isLight:      true,
    primary:      "#e11d48",
    secondary:    "#be123c",
    accent:       "#fb7185",
    lightBg:      "rgba(225, 29, 72, 0.10)",
    badgeBorder:  "rgba(225, 29, 72, 0.35)",
    glowColor:    "rgba(225, 29, 72, 0.28)",
    textColor:    "#be123c",
    headingColor: "#4c0519",
    subtextColor: "rgba(76, 5, 25, 0.72)",
    mutedColor:   "rgba(76, 5, 25, 0.45)",
    bodyBg:       "#fff9fa",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(225, 29, 72, 0.14) 0%, rgba(251, 113, 133, 0.05) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(251, 113, 133, 0.08) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(225, 29, 72, 0.05) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, #ffffff 0%, #fff1f2 100%)",
    cardBgActive: "linear-gradient(180deg, #ffe4e6 0%, #fecdd3 100%)",
    cardBorder:   "rgba(225, 29, 72, 0.18)",
    headerBg:     "rgba(255, 255, 255, 0.94)",
    stickyBarBg:  "rgba(255, 255, 255, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(225,29,72,0.85), rgba(251,113,133,0.65), rgba(190,18,60,0.35))",
    pillBg:       "rgba(0, 0, 0, 0.04)",
    pillColor:    "rgba(76, 5, 25, 0.65)",
    btnGradient:  "from-rose-600 to-pink-500 hover:from-rose-500 hover:to-pink-500",
    activePill:   "from-rose-600 to-pink-500",
    tagGradient:  "linear-gradient(90deg, rgba(225,29,72,0.92), rgba(251,113,133,0.85))",
    heroGlow:     "rgba(225, 29, 72, 0.60)",
  },

  // Alias for backward compatibility
  GOLDEN_CHAMPAGNE: {
    id:           "PEARL_CHAMPAGNE",
    name:         "Porcelain White & Imperial Gold",
    tagline:      "Pristine White Michelin & Champagne Gold",
    description:  "Pristine porcelain white background, warm imperial gold accents, and sharp contrast typography for high-end Michelin dining.",
    emoji:        "👑",
    isLight:      true,
    primary:      "#d97706",
    secondary:    "#b45309",
    accent:       "#f59e0b",
    lightBg:      "rgba(217, 119, 6, 0.10)",
    badgeBorder:  "rgba(217, 119, 6, 0.35)",
    glowColor:    "rgba(217, 119, 6, 0.28)",
    textColor:    "#b45309",
    headingColor: "#1c1917",
    subtextColor: "rgba(28, 25, 23, 0.72)",
    mutedColor:   "rgba(28, 25, 23, 0.45)",
    bodyBg:       "#fbfaf8",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(217, 119, 6, 0.14) 0%, rgba(245, 158, 11, 0.05) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(251, 191, 36, 0.08) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(217, 119, 6, 0.05) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, #ffffff 0%, #fdfbf7 100%)",
    cardBgActive: "linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)",
    cardBorder:   "rgba(217, 119, 6, 0.18)",
    headerBg:     "rgba(255, 255, 255, 0.94)",
    stickyBarBg:  "rgba(255, 255, 255, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(217,119,6,0.85), rgba(245,158,11,0.65), rgba(180,83,9,0.35))",
    pillBg:       "rgba(0, 0, 0, 0.04)",
    pillColor:    "rgba(28, 25, 23, 0.65)",
    btnGradient:  "from-amber-600 via-orange-500 to-amber-600 hover:from-amber-500 hover:to-orange-500",
    activePill:   "from-amber-600 to-orange-500",
    tagGradient:  "linear-gradient(90deg, rgba(217,119,6,0.92), rgba(245,158,11,0.85))",
    heroGlow:     "rgba(217, 119, 6, 0.60)",
  },
};

export const PALETTE_LIST: ThemePalette[] = [
  THEME_PALETTES.SUNSET_ORANGE,
  THEME_PALETTES.PEARL_CHAMPAGNE,
  THEME_PALETTES.EMERALD_JADE,
  THEME_PALETTES.MIDNIGHT_SAPPHIRE,
  THEME_PALETTES.RIVIERA_CYAN,
  THEME_PALETTES.MYSTIC_AMETHYST,
  THEME_PALETTES.CRIMSON_RUBY,
  THEME_PALETTES.ROSE_QUARTZ,
];

export function getThemePalette(key?: string | null): ThemePalette {
  if (key && key in THEME_PALETTES) {
    return THEME_PALETTES[key as ThemeKey];
  }
  return THEME_PALETTES.SUNSET_ORANGE;
}
