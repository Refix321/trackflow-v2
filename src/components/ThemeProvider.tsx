"use client";

import { useCallback, useEffect, useState } from "react";
import { ThemeContext } from "./ThemeContext";

type Theme = "light" | "dark" | "system";

function applyTheme(next: Theme) {
  const root = document.documentElement;
  const isDark =
    next === "dark" ||
    (next === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", isDark);
}

export function ThemeProvider({
  children,
  defaultTheme = "system",
  ...props
}: {
  children: React.ReactNode;
  defaultTheme?: Theme;
  attribute?: string;
  enableSystem?: boolean;
  disableTransitionOnChange?: boolean;
}) {
  const [theme, setTheme] = useState<Theme>(defaultTheme);

  const readStored = useCallback((): Theme => {
    try {
      const stored = window.localStorage.getItem("trackflow.theme");
      if (stored === "light" || stored === "dark" || stored === "system") {
        return stored;
      }
    } catch {
      // fall through to default
    }
    return defaultTheme;
  }, [defaultTheme]);

  useEffect(() => {
    setTheme(readStored());
  }, [readStored]);

  useEffect(() => {
    applyTheme(theme);

    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  const value = {
    theme,
    setTheme: (next: Theme) => {
      try {
        window.localStorage.setItem("trackflow.theme", next);
      } catch {
        // ignore storage failures
      }
      setTheme(next);
    },
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
