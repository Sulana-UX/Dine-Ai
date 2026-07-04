"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Moon, Sun } from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}

// ── Context ───────────────────────────────────────────────────────────────────

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  isDark: false,
  toggleTheme: () => {},
});

// ── Initial theme resolver ────────────────────────────────────────────────────
// Runs once as a lazy useState initializer (not inside an effect), so it's
// safe from the react-hooks/set-state-in-effect rule and SSR-friendly.

function resolveInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";

  const saved = localStorage.getItem("dineai_theme");
  if (saved === "dark" || saved === "light") return saved;

  // Migrate from the old boolean key used before this provider existed
  if (localStorage.getItem("dineai_dark_mode") === "true") return "dark";

  // Fall back to the OS/browser preference
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

// ── Provider ──────────────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Lazy initializer reads localStorage/system-pref once on the client.
  // SSR always gets "light" (window undefined), so there is no
  // server/client state mismatch — the document class is a DOM concern only.
  const [theme, setTheme] = useState<Theme>(resolveInitialTheme);

  // This effect only UPDATES external systems (DOM class + localStorage) with
  // the current React state — the correct use of useEffect.
  // It fires on mount (applying the initial class) and on every theme change.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("dineai_theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(
    () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    [],
  );

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === "dark", toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

// ── ThemeToggle button ────────────────────────────────────────────────────────
// Both icons live in the DOM at all times; CSS dark: classes control which one
// is visible. This avoids any server/client render mismatch because the button
// structure is identical on every render regardless of the saved theme.

export function ThemeToggle({ className }: { className?: string }) {
  const { toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className={`p-2 rounded-xl transition-colors text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-amber-400 dark:hover:bg-white/10 dark:hover:text-amber-300 ${className ?? ""}`}
    >
      <Moon className="block dark:hidden w-[18px] h-[18px]" strokeWidth={2} />
      <Sun  className="hidden dark:block w-[18px] h-[18px]" strokeWidth={2} />
    </button>
  );
}
