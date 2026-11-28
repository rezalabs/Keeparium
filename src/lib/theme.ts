import type { ThemePref } from "./types";
import { THEME_STORAGE_KEY } from "./constants";

export function readStoredTheme(): ThemePref | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    if (value === "auto" || value === "light" || value === "dark") return value;
  } catch {
    /* localStorage may be unavailable (private mode); fall back to auto. */
  }
  return null;
}

export function writeStoredTheme(theme: ThemePref): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* Persistence is best-effort. */
  }
}

export function prefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

export function effectiveTheme(pref: ThemePref): "light" | "dark" {
  return pref === "auto" ? (prefersDark() ? "dark" : "light") : pref;
}

export function applyTheme(pref: ThemePref): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", effectiveTheme(pref));
  writeStoredTheme(pref);
}
