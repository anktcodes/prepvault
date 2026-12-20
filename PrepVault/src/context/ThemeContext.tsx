import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const THEME_STORAGE_KEY = "prepvault_theme_mode_v1";

export type ThemeMode = "light" | "dark";

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  primary: string;
  headerBg: string;
  headerText: string;
  headerSubtext: string;
  navBg: string;
  navBorder: string;
  cardShadowOpacity: number;
}

const LIGHT_COLORS: ThemeColors = {
  background: "#f8fafc",
  surface: "#ffffff",
  surfaceMuted: "#f1f5f9",
  text: "#1e293b",
  textSecondary: "#475569",
  textMuted: "#64748b",
  border: "#e2e8f0",
  primary: "#2563eb",
  headerBg: "#1e1b4b",
  headerText: "#ffffff",
  headerSubtext: "#94a3b8",
  navBg: "#ffffff",
  navBorder: "#e2e8f0",
  cardShadowOpacity: 0.05,
};

const DARK_COLORS: ThemeColors = {
  background: "#0f172a",
  surface: "#1e293b",
  surfaceMuted: "#0b1120",
  text: "#f8fafc",
  textSecondary: "#cbd5e1",
  textMuted: "#94a3b8",
  border: "#334155",
  primary: "#3b82f6",
  headerBg: "#0b1120",
  headerText: "#f8fafc",
  headerSubtext: "#94a3b8",
  navBg: "#0f172a",
  navBorder: "#1e293b",
  cardShadowOpacity: 0.3,
};

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === "dark" || saved === "light") {
          setMode(saved);
        }
      })
      .catch(() => {
        // ignore storage read error
      });
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setMode(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {
      // ignore storage write error
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {
        // ignore storage write error
      });
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === "dark",
      colors: mode === "dark" ? DARK_COLORS : LIGHT_COLORS,
      toggleTheme,
      setTheme,
    }),
    [mode, toggleTheme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
}

const DARK_BG_MAP: Record<string, string> = {
  "#f8fafc": "#0f172a",
  "#f1f5f9": "#0b1120",
  "#ffffff": "#1e293b",
  "#fff": "#1e293b",
  "#e2e8f0": "#334155",
  "#1e1b4b": "#0b1120",
  "#f0f9ff": "#172554",
  "#eff6ff": "#1e3a5f",
  "#dbeafe": "#1e3a8a",
  "#f0fdf4": "#052e16",
  "#dcfce7": "#14532d",
  "#fffbeb": "#271b05",
  "#fef3c7": "#451a03",
  "#fef2f2": "#2a0e0e",
  "#fee2e2": "#450a0a",
  "#f5f3ff": "#1e1b4b",
  "#ede9fe": "#2e1065",
  "#ffffffee": "#0f172aee",
};

const DARK_BORDER_MAP: Record<string, string> = {
  "#e2e8f0": "#334155",
  "#cbd5e1": "#475569",
  "#f1f5f9": "#1e293b",
  "#fde68a": "#78350f",
  "#fcd34d": "#92400e",
  "#bbf7d0": "#166534",
  "#bfdbfe": "#1d4ed8",
  "#fecaca": "#7f1d1d",
  "#ddd6fe": "#4c1d95",
};

const DARK_TEXT_MAP: Record<string, string> = {
  "#0f172a": "#f8fafc",
  "#1e293b": "#f1f5f9",
  "#334155": "#e2e8f0",
  "#475569": "#cbd5e1",
  "#64748b": "#94a3b8",
  "#1e1b4b": "#e2e8f0",
  "#166534": "#86efac",
  "#15803d": "#4ade80",
  "#b45309": "#fbbf24",
  "#92400e": "#fcd34d",
  "#1d4ed8": "#93c5fd",
  "#2563eb": "#60a5fa",
};

function mapStyleForDark(style: any): any {
  if (!style || typeof style !== "object") return style;
  const next: Record<string, any> = { ...style };

  if (typeof next.backgroundColor === "string") {
    const key = next.backgroundColor.toLowerCase();
    if (DARK_BG_MAP[key]) next.backgroundColor = DARK_BG_MAP[key];
  }
  if (typeof next.borderColor === "string") {
    const key = next.borderColor.toLowerCase();
    if (DARK_BORDER_MAP[key]) next.borderColor = DARK_BORDER_MAP[key];
  }
  if (typeof next.borderTopColor === "string") {
    const key = next.borderTopColor.toLowerCase();
    if (DARK_BORDER_MAP[key]) next.borderTopColor = DARK_BORDER_MAP[key];
  }
  if (typeof next.borderBottomColor === "string") {
    const key = next.borderBottomColor.toLowerCase();
    if (DARK_BORDER_MAP[key]) next.borderBottomColor = DARK_BORDER_MAP[key];
  }
  if (typeof next.color === "string") {
    const key = next.color.toLowerCase();
    if (DARK_TEXT_MAP[key]) next.color = DARK_TEXT_MAP[key];
  }
  return next;
}

export function useThemedStyles<T extends Record<string, any>>(
  baseStyles: T,
  preserveKeys: (keyof T)[] = [],
): T {
  const { isDark } = useTheme();
  return useMemo(() => {
    if (!isDark) return baseStyles;
    const preserve = new Set<string>(preserveKeys as string[]);
    const out: Record<string, any> = {};
    for (const key of Object.keys(baseStyles)) {
      out[key] = preserve.has(key)
        ? baseStyles[key]
        : mapStyleForDark(baseStyles[key]);
    }
    return out as T;
  }, [isDark, baseStyles]);
}
