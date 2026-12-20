export type ThemeMode = "dark" | "light" | "system";
export type MotionMode = "system" | "reduced";

const THEME_STORAGE_KEY = "strata_theme_mode";
const MOTION_STORAGE_KEY = "strata_motion_mode";

function safeGetStorage(key: string): string | null {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota or restricted-context failures
  }
}

export function resolveEffectiveMode(mode: ThemeMode): "dark" | "light" {
  if (mode === "dark" || mode === "light") return mode;
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: light)").matches
  ) {
    return "light";
  }
  return "dark";
}

export function readInitialThemeMode(): ThemeMode {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const paramTheme = params.get("theme");
    if (paramTheme === "dark" || paramTheme === "light") {
      return paramTheme;
    }
  }
  const stored = safeGetStorage(THEME_STORAGE_KEY);
  if (stored === "dark" || stored === "light" || stored === "system") {
    return stored;
  }
  return "dark";
}

export function readInitialMotionMode(): MotionMode {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const paramMotion = params.get("motion");
    if (paramMotion === "reduced") {
      return "reduced";
    }
  }
  const stored = safeGetStorage(MOTION_STORAGE_KEY);
  if (stored === "reduced" || stored === "system") {
    return stored;
  }
  return "system";
}

export function applyThemeMode(mode: ThemeMode, persist = true): "dark" | "light" {
  const effective = resolveEffectiveMode(mode);
  if (typeof document !== "undefined") {
    document.documentElement.dataset.mode = effective;
  }
  if (persist) {
    safeSetStorage(THEME_STORAGE_KEY, mode);
  }
  return effective;
}

export function applyMotionMode(mode: MotionMode, persist = true): void {
  if (typeof document !== "undefined") {
    if (mode === "reduced") {
      document.documentElement.dataset.motion = "reduced";
    } else {
      delete document.documentElement.dataset.motion;
    }
  }
  if (persist) {
    safeSetStorage(MOTION_STORAGE_KEY, mode);
  }
}

export function bootstrapThemeAndMotion(): {
  themeMode: ThemeMode;
  motionMode: MotionMode;
} {
  const params =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const hasThemeOverride =
    params?.get("theme") === "dark" || params?.get("theme") === "light";
  const hasMotionOverride = params?.get("motion") === "reduced";

  const themeMode = readInitialThemeMode();
  const motionMode = readInitialMotionMode();

  applyThemeMode(themeMode, !hasThemeOverride);
  applyMotionMode(motionMode, !hasMotionOverride);

  return { themeMode, motionMode };
}
