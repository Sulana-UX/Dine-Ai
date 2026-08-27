export type ThemeKey =
  | "SUNSET_ORANGE"
  | "EMERALD_JADE"
  | "CRIMSON_RUBY"
  | "MIDNIGHT_SAPPHIRE"
  | "GOLDEN_CHAMPAGNE"
  | "MYSTIC_AMETHYST";

export interface ThemePalette {
  id:           ThemeKey;
  name:         string;
  tagline:      string;
  description:  string;
  emoji:        string;
  
  // Hex Colors
  primary:      string;
  secondary:    string;
  accent:       string;
  lightBg:      string;
  badgeBorder:  string;
  glowColor:    string;
  textColor:    string;
  
  // Ambient Background & Atmosphere Tokens
  bodyBg:       string;
  ambientTop:   string;
  ambientMid:   string;
  cardBg:       string;
  cardBgActive: string;
  headerBg:     string;
  stickyBarBg:  string;
  logoRing:     string;

  // CSS Classes / Gradients
  btnGradient:  string;
  activePill:   string;
  tagGradient:  string;
  heroGlow:     string;
}

export const THEME_PALETTES: Record<ThemeKey, ThemePalette> = {
  SUNSET_ORANGE: {
    id:           "SUNSET_ORANGE",
    name:         "Aura Sunset Amber",
    tagline:      "Signature Aura Warmth",
    description:  "Classic warm honey amber and radiant sunset glow. The signature Aura look.",
    emoji:        "🌅",
    primary:      "#f97316",
    secondary:    "#ea580c",
    accent:       "#f59e0b",
    lightBg:      "rgba(249, 115, 22, 0.12)",
    badgeBorder:  "rgba(251, 191, 36, 0.35)",
    glowColor:    "rgba(249, 115, 22, 0.40)",
    textColor:    "#fbbf24",
    bodyBg:       "#0a0806",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(249, 115, 22, 0.20) 0%, rgba(245, 158, 11, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(234, 88, 12, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(245, 158, 11, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(22, 18, 14, 0.95) 0%, rgba(10, 8, 6, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(32, 22, 15, 0.98) 0%, rgba(14, 10, 7, 0.98) 100%)",
    headerBg:     "rgba(10, 8, 6, 0.95)",
    stickyBarBg:  "rgba(10, 8, 6, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(249,115,22,0.85), rgba(251,191,36,0.55), rgba(180,83,9,0.30))",
    btnGradient:  "from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-500",
    activePill:   "from-amber-600 to-orange-500",
    tagGradient:  "linear-gradient(90deg, rgba(120,53,15,0.92), rgba(217,119,6,0.85))",
    heroGlow:     "rgba(251, 191, 36, 0.70)",
  },

  EMERALD_JADE: {
    id:           "EMERALD_JADE",
    name:         "Royal Emerald & Jade",
    tagline:      "Botanical & Fresh Luxury",
    description:  "Luminous jade crystals and deep imperial forest greens for an organic luxury feel.",
    emoji:        "🌿",
    primary:      "#10b981",
    secondary:    "#059669",
    accent:       "#34d399",
    lightBg:      "rgba(16, 185, 129, 0.12)",
    badgeBorder:  "rgba(52, 211, 153, 0.35)",
    glowColor:    "rgba(16, 185, 129, 0.40)",
    textColor:    "#6ee7b7",
    bodyBg:       "#040a07",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(16, 185, 129, 0.20) 0%, rgba(5, 150, 105, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(5, 150, 105, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(16, 185, 129, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(8, 22, 16, 0.95) 0%, rgba(4, 11, 8, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(12, 32, 22, 0.98) 0%, rgba(5, 15, 10, 0.98) 100%)",
    headerBg:     "rgba(4, 10, 7, 0.95)",
    stickyBarBg:  "rgba(4, 10, 7, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(16,185,129,0.85), rgba(52,211,153,0.55), rgba(6,78,59,0.30))",
    btnGradient:  "from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-500",
    activePill:   "from-emerald-600 to-teal-500",
    tagGradient:  "linear-gradient(90deg, rgba(6,78,59,0.92), rgba(5,150,105,0.85))",
    heroGlow:     "rgba(52, 211, 153, 0.70)",
  },

  CRIMSON_RUBY: {
    id:           "CRIMSON_RUBY",
    name:         "Crimson Ruby & Rose",
    tagline:      "Romantic Velvet Dining",
    description:  "Rich burgundy velvet and radiant ruby reflections. Ideal for steaks, wine & candlelit evenings.",
    emoji:        "🍷",
    primary:      "#e11d48",
    secondary:    "#be123c",
    accent:       "#f43f5e",
    lightBg:      "rgba(225, 29, 72, 0.12)",
    badgeBorder:  "rgba(244, 63, 94, 0.35)",
    glowColor:    "rgba(225, 29, 72, 0.40)",
    textColor:    "#fda4af",
    bodyBg:       "#0a0406",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(225, 29, 72, 0.20) 0%, rgba(190, 18, 60, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(190, 18, 60, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(225, 29, 72, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(24, 10, 14, 0.95) 0%, rgba(12, 4, 7, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(34, 12, 19, 0.98) 0%, rgba(16, 5, 9, 0.98) 100%)",
    headerBg:     "rgba(10, 4, 6, 0.95)",
    stickyBarBg:  "rgba(10, 4, 6, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(225,29,72,0.85), rgba(244,63,94,0.55), rgba(136,19,55,0.30))",
    btnGradient:  "from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-500",
    activePill:   "from-rose-600 to-red-500",
    tagGradient:  "linear-gradient(90deg, rgba(136,19,55,0.92), rgba(190,18,60,0.85))",
    heroGlow:     "rgba(244, 63, 94, 0.70)",
  },

  MIDNIGHT_SAPPHIRE: {
    id:           "MIDNIGHT_SAPPHIRE",
    name:         "Midnight Sapphire & Cobalt",
    tagline:      "Modern Rooftop & Lounge",
    description:  "Deep oceanic indigo and electric cobalt blues for modern rooftop cocktail bars and lounges.",
    emoji:        "✨",
    primary:      "#3b82f6",
    secondary:    "#2563eb",
    accent:       "#60a5fa",
    lightBg:      "rgba(59, 130, 246, 0.12)",
    badgeBorder:  "rgba(96, 165, 250, 0.35)",
    glowColor:    "rgba(59, 130, 246, 0.40)",
    textColor:    "#93c5fd",
    bodyBg:       "#04060c",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(59, 130, 246, 0.20) 0%, rgba(37, 99, 235, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(37, 99, 235, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(59, 130, 246, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(8, 14, 26, 0.95) 0%, rgba(4, 7, 14, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(12, 22, 38, 0.98) 0%, rgba(5, 9, 18, 0.98) 100%)",
    headerBg:     "rgba(4, 6, 12, 0.95)",
    stickyBarBg:  "rgba(4, 6, 12, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(59,130,246,0.85), rgba(96,165,250,0.55), rgba(30,58,138,0.30))",
    btnGradient:  "from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-500",
    activePill:   "from-blue-600 to-indigo-500",
    tagGradient:  "linear-gradient(90deg, rgba(30,58,138,0.92), rgba(37,99,235,0.85))",
    heroGlow:     "rgba(96, 165, 250, 0.70)",
  },

  GOLDEN_CHAMPAGNE: {
    id:           "GOLDEN_CHAMPAGNE",
    name:         "Imperial Gold & Champagne",
    tagline:      "Ultra-Fine Michelin Dining",
    description:  "Gleaming royal gold and effervescent champagne tones for elite high-end gastronomy.",
    emoji:        "👑",
    primary:      "#eab308",
    secondary:    "#ca8a04",
    accent:       "#fde047",
    lightBg:      "rgba(234, 179, 8, 0.12)",
    badgeBorder:  "rgba(253, 224, 71, 0.35)",
    glowColor:    "rgba(234, 179, 8, 0.40)",
    textColor:    "#fef08a",
    bodyBg:       "#090804",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(234, 179, 8, 0.20) 0%, rgba(202, 138, 4, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(202, 138, 4, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(234, 179, 8, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(22, 19, 10, 0.95) 0%, rgba(10, 8, 4, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(32, 26, 12, 0.98) 0%, rgba(14, 11, 5, 0.98) 100%)",
    headerBg:     "rgba(9, 8, 4, 0.95)",
    stickyBarBg:  "rgba(9, 8, 4, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(234,179,8,0.85), rgba(253,224,71,0.55), rgba(113,63,18,0.30))",
    btnGradient:  "from-yellow-600 to-amber-500 hover:from-yellow-500 hover:to-amber-500",
    activePill:   "from-yellow-600 to-amber-500",
    tagGradient:  "linear-gradient(90deg, rgba(113,63,18,0.92), rgba(202,138,4,0.85))",
    heroGlow:     "rgba(253, 224, 71, 0.70)",
  },

  MYSTIC_AMETHYST: {
    id:           "MYSTIC_AMETHYST",
    name:         "Mystic Amethyst & Violet",
    tagline:      "Chic Nightlife & Speakeasy",
    description:  "Hypnotic royal violet and neon amethyst for chic speakeasies and mood-lit lounges.",
    emoji:        "🔮",
    primary:      "#8b5cf6",
    secondary:    "#7c3aed",
    accent:       "#a78bfa",
    lightBg:      "rgba(139, 92, 246, 0.12)",
    badgeBorder:  "rgba(167, 139, 250, 0.35)",
    glowColor:    "rgba(139, 92, 246, 0.40)",
    textColor:    "#c4b5fd",
    bodyBg:       "#07050d",
    ambientTop:   "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(139, 92, 246, 0.20) 0%, rgba(124, 58, 237, 0.07) 50%, transparent 100%)",
    ambientMid:   "radial-gradient(circle 600px at 100% 30%, rgba(124, 58, 237, 0.09) 0%, transparent 70%), radial-gradient(circle 500px at 0% 70%, rgba(139, 92, 246, 0.07) 0%, transparent 70%)",
    cardBg:       "linear-gradient(180deg, rgba(18, 12, 28, 0.95) 0%, rgba(8, 5, 14, 0.98) 100%)",
    cardBgActive: "linear-gradient(180deg, rgba(28, 16, 42, 0.98) 0%, rgba(11, 7, 18, 0.98) 100%)",
    headerBg:     "rgba(7, 5, 13, 0.95)",
    stickyBarBg:  "rgba(7, 5, 13, 0.96)",
    logoRing:     "linear-gradient(135deg, rgba(139,92,246,0.85), rgba(167,139,250,0.55), rgba(76,29,149,0.30))",
    btnGradient:  "from-violet-600 to-purple-500 hover:from-violet-500 hover:to-purple-500",
    activePill:   "from-violet-600 to-purple-500",
    tagGradient:  "linear-gradient(90deg, rgba(76,29,149,0.92), rgba(124,58,237,0.85))",
    heroGlow:     "rgba(167, 139, 250, 0.70)",
  },
};

export const PALETTE_LIST: ThemePalette[] = [
  THEME_PALETTES.SUNSET_ORANGE,
  THEME_PALETTES.EMERALD_JADE,
  THEME_PALETTES.CRIMSON_RUBY,
  THEME_PALETTES.MIDNIGHT_SAPPHIRE,
  THEME_PALETTES.GOLDEN_CHAMPAGNE,
  THEME_PALETTES.MYSTIC_AMETHYST,
];

export function getThemePalette(key?: string | null): ThemePalette {
  if (key && key in THEME_PALETTES) {
    return THEME_PALETTES[key as ThemeKey];
  }
  return THEME_PALETTES.SUNSET_ORANGE;
}
