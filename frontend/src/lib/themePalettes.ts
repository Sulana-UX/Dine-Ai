export type ThemeKey =
  | "SUNSET_ORANGE"
  | "EMERALD_JADE"
  | "CRIMSON_RUBY"
  | "MIDNIGHT_SAPPHIRE"
  | "GOLDEN_CHAMPAGNE"
  | "MYSTIC_AMETHYST";

export interface ThemePalette {
  id:          ThemeKey;
  name:        string;
  tagline:     string;
  description: string;
  emoji:       string;
  
  // Hex Colors
  primary:     string;
  secondary:   string;
  accent:      string;
  lightBg:     string;
  badgeBorder: string;
  glowColor:   string;
  textColor:   string;
  
  // CSS Classes / Gradients
  btnGradient: string;
  activePill:  string;
  tagGradient: string;
  heroGlow:    string;
}

export const THEME_PALETTES: Record<ThemeKey, ThemePalette> = {
  SUNSET_ORANGE: {
    id:          "SUNSET_ORANGE",
    name:        "Aura Sunset Amber",
    tagline:     "Signature Aura Warmth",
    description: "Classic warm honey amber and radiant sunset glow. The signature Aura look.",
    emoji:       "🌅",
    primary:     "#f97316",
    secondary:   "#ea580c",
    accent:      "#f59e0b",
    lightBg:     "rgba(249, 115, 22, 0.12)",
    badgeBorder: "rgba(251, 191, 36, 0.35)",
    glowColor:   "rgba(249, 115, 22, 0.40)",
    textColor:   "#fbbf24",
    btnGradient: "from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-500",
    activePill:  "from-amber-600 to-orange-500",
    tagGradient: "linear-gradient(90deg, rgba(120,53,15,0.92), rgba(217,119,6,0.85))",
    heroGlow:    "rgba(251, 191, 36, 0.70)",
  },

  EMERALD_JADE: {
    id:          "EMERALD_JADE",
    name:        "Royal Emerald & Jade",
    tagline:     "Botanical & Fresh Luxury",
    description: "Luminous jade crystals and deep imperial forest greens for an organic luxury feel.",
    emoji:       "🌿",
    primary:     "#10b981",
    secondary:   "#059669",
    accent:      "#34d399",
    lightBg:     "rgba(16, 185, 129, 0.12)",
    badgeBorder: "rgba(52, 211, 153, 0.35)",
    glowColor:   "rgba(16, 185, 129, 0.40)",
    textColor:   "#6ee7b7",
    btnGradient: "from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-500",
    activePill:  "from-emerald-600 to-teal-500",
    tagGradient: "linear-gradient(90deg, rgba(6,78,59,0.92), rgba(5,150,105,0.85))",
    heroGlow:    "rgba(52, 211, 153, 0.70)",
  },

  CRIMSON_RUBY: {
    id:          "CRIMSON_RUBY",
    name:        "Crimson Ruby & Rose",
    tagline:     "Romantic Velvet Dining",
    description: "Rich burgundy velvet and radiant ruby reflections. Ideal for steaks, wine & candlelit evenings.",
    emoji:       "🍷",
    primary:     "#e11d48",
    secondary:   "#be123c",
    accent:      "#f43f5e",
    lightBg:     "rgba(225, 29, 72, 0.12)",
    badgeBorder: "rgba(244, 63, 94, 0.35)",
    glowColor:   "rgba(225, 29, 72, 0.40)",
    textColor:   "#fda4af",
    btnGradient: "from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-500",
    activePill:  "from-rose-600 to-red-500",
    tagGradient: "linear-gradient(90deg, rgba(136,19,55,0.92), rgba(190,18,60,0.85))",
    heroGlow:    "rgba(244, 63, 94, 0.70)",
  },

  MIDNIGHT_SAPPHIRE: {
    id:          "MIDNIGHT_SAPPHIRE",
    name:        "Midnight Sapphire & Cobalt",
    tagline:     "Modern Rooftop & Lounge",
    description: "Deep oceanic indigo and electric cobalt blues for modern rooftop cocktail bars and lounges.",
    emoji:       "✨",
    primary:     "#3b82f6",
    secondary:   "#2563eb",
    accent:      "#60a5fa",
    lightBg:     "rgba(59, 130, 246, 0.12)",
    badgeBorder: "rgba(96, 165, 250, 0.35)",
    glowColor:   "rgba(59, 130, 246, 0.40)",
    textColor:   "#93c5fd",
    btnGradient: "from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-500",
    activePill:  "from-blue-600 to-indigo-500",
    tagGradient: "linear-gradient(90deg, rgba(30,58,138,0.92), rgba(37,99,235,0.85))",
    heroGlow:    "rgba(96, 165, 250, 0.70)",
  },

  GOLDEN_CHAMPAGNE: {
    id:          "GOLDEN_CHAMPAGNE",
    name:        "Imperial Gold & Champagne",
    tagline:     "Ultra-Fine Michelin Dining",
    description: "Gleaming royal gold and effervescent champagne tones for elite high-end gastronomy.",
    emoji:       "👑",
    primary:     "#eab308",
    secondary:   "#ca8a04",
    accent:      "#fde047",
    lightBg:     "rgba(234, 179, 8, 0.12)",
    badgeBorder: "rgba(253, 224, 71, 0.35)",
    glowColor:   "rgba(234, 179, 8, 0.40)",
    textColor:   "#fef08a",
    btnGradient: "from-yellow-600 to-amber-500 hover:from-yellow-500 hover:to-amber-500",
    activePill:  "from-yellow-600 to-amber-500",
    tagGradient: "linear-gradient(90deg, rgba(113,63,18,0.92), rgba(202,138,4,0.85))",
    heroGlow:    "rgba(253, 224, 71, 0.70)",
  },

  MYSTIC_AMETHYST: {
    id:          "MYSTIC_AMETHYST",
    name:        "Mystic Amethyst & Violet",
    tagline:     "Chic Nightlife & Speakeasy",
    description: "Hypnotic royal violet and neon amethyst for chic speakeasies and mood-lit lounges.",
    emoji:       "🔮",
    primary:     "#8b5cf6",
    secondary:   "#7c3aed",
    accent:      "#a78bfa",
    lightBg:     "rgba(139, 92, 246, 0.12)",
    badgeBorder: "rgba(167, 139, 250, 0.35)",
    glowColor:   "rgba(139, 92, 246, 0.40)",
    textColor:   "#c4b5fd",
    btnGradient: "from-violet-600 to-purple-500 hover:from-violet-500 hover:to-purple-500",
    activePill:  "from-violet-600 to-purple-500",
    tagGradient: "linear-gradient(90deg, rgba(76,29,149,0.92), rgba(124,58,237,0.85))",
    heroGlow:    "rgba(167, 139, 250, 0.70)",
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
