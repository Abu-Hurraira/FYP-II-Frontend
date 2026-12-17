/** Light / dark theme: remembers the choice and applies the "dark" class to the page. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "fms-theme";

/** Reads the saved theme ("light" or "dark") from localStorage. */
export function getStoredTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // ignore
  }
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

/** Applies the theme by adding/removing the "dark" class on the page. */
export function applyThemeClass(mode) {
  const root = document.documentElement;
  if (mode === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
  root.dataset.theme = mode;
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

const ThemeContext = createContext({
  theme: "light",
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

/** Provides the current theme and functions to change it. */
export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    if (typeof document !== "undefined") {
      return document.documentElement.classList.contains("dark") ? "dark" : getStoredTheme();
    }
    return "light";
  });

  // Applies the theme whenever it changes.
  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  // Sets the theme to light or dark.
  const setTheme = useCallback((mode) => {
    setThemeState(mode === "dark" ? "dark" : "light");
  }, []);

  // Switches between light and dark.
  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  // Values shared with all screens.
  const value = useMemo(
    () => ({
      theme,
      isDark: theme === "dark",
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Hook to read or change the theme. */
export function useTheme() {
  return useContext(ThemeContext);
}
