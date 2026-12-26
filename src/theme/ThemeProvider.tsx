import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";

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

// Holds a choice only when it differs from the device. index.html reads it too.
const STORAGE_KEY = "cmech-studio:appearance-choice";
// Earlier versions saved the device's setting here as if the reader had chosen it
const OLD_STORAGE_KEY = "cmech-studio:appearance";

const deviceDark = window.matchMedia("(prefers-color-scheme: dark)");
const readDevice = (): Appearance => (deviceDark.matches ? "dark" : "light");

function subscribeToDevice(onChange: () => void) {
  deviceDark.addEventListener("change", onChange);
  return () => deviceDark.removeEventListener("change", onChange);
}

function readChoice(): Appearance | null {
  try {
    window.localStorage.removeItem(OLD_STORAGE_KEY);
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage is blocked: follow the device
  }
  return null;
}

function saveChoice(choice: Appearance | null) {
  try {
    if (choice) window.localStorage.setItem(STORAGE_KEY, choice);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked: the choice lasts until the page closes
  }
}

/** Colours the page, and the browser's own bar on phones to match. */
function applyAppearance(appearance: Appearance) {
  const root = document.documentElement;
  root.setAttribute("data-theme", appearance);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", getComputedStyle(root).getPropertyValue("--page-bg").trim());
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
  const [choice, setChoice] = useState(readChoice);
  const device = useSyncExternalStore(subscribeToDevice, readDevice);
  const appearance = choice ?? device;
  const [palette, setPalette] = useState<StudioPalette>(() => {
    applyAppearance(appearance);
    return readComputedPalette();
  });

  useEffect(() => {
    applyAppearance(appearance);
    setPalette(readComputedPalette());
  }, [appearance]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      appearance,
      toggleAppearance: () => {
        const wanted: Appearance = appearance === "light" ? "dark" : "light";
        // Back in step with the device: go on following it
        const next = wanted === device ? null : wanted;
        saveChoice(next);
        setChoice(next);
      },
      palette,
    }),
    [appearance, device, palette],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppearance(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useAppearance must be used inside ThemeProvider");
  return ctx;
}
