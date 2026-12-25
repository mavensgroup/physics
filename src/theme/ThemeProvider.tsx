import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Appearance = "light" | "dark";

export interface StudioPalette {
  grid: string;
  axis: string;
  trajectory: string;
  secondary: string;
  potential: string;
  force: string;
  reference: string;
  ink: string;
  muted: string;
  /** Background the figures sit on, used to keep labels legible over lines. */
  surface: string;
  font: string;
}

interface ThemeContextValue {
  appearance: Appearance;
  toggleAppearance: () => void;
  palette: StudioPalette;
}

const STORAGE_KEY = "cmech-studio:appearance";

function readInitialAppearance(): Appearance {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage is blocked: follow the system setting
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readComputedPalette(): StudioPalette {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    grid: token("--phys-grid"),
    axis: token("--phys-axis"),
    trajectory: token("--phys-trajectory"),
    secondary: token("--phys-secondary"),
    potential: token("--phys-potential"),
    force: token("--phys-force"),
    reference: token("--phys-reference"),
    ink: token("--phys-ink"),
    muted: token("--phys-muted"),
    surface: token("--surface"),
    font: token("--font-sans"),
  };
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState<Appearance>(readInitialAppearance);
  const [palette, setPalette] = useState<StudioPalette>(() => {
    document.documentElement.setAttribute("data-theme", readInitialAppearance());
    return readComputedPalette();
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", appearance);
    try {
      window.localStorage.setItem(STORAGE_KEY, appearance);
    } catch {
      // Storage is blocked: the choice lasts until the page closes
    }
    setPalette(readComputedPalette());
  }, [appearance]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      appearance,
      toggleAppearance: () => setAppearance((prev) => (prev === "light" ? "dark" : "light")),
      palette,
    }),
    [appearance, palette],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppearance(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useAppearance must be used inside ThemeProvider");
  return ctx;
}
