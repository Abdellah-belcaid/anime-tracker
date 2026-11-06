import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { prefersReducedMotion } from "../lib/motion";
import { resolvePalette, type PaletteChoice, type PaletteId } from "../lib/palettes";

export type ThemeChoice = "light" | "dark" | "system";
type Resolved = "light" | "dark";
/** "calm" turns off decorative motion (katana cut, particles, shoji doors, marquee, tilt) but keeps feedback. */
export type MotionLevel = "full" | "calm";

interface Prefs {
  theme: ThemeChoice;
  palette: PaletteChoice;
  motion: MotionLevel;
  /** Particles on the home hero. Key kept as "petals" for old saves. */
  petals: boolean;
  /** New-episode phone notifications (Android app only). */
  alerts: boolean;
}

type Origin = { x: number; y: number };

interface PrefsContext extends Prefs {
  resolved: Resolved;
  /** The palette actually showing (Seasonal resolved to a real one). */
  activePalette: PaletteId;
  /** Pass the click origin to spread the new look out from that point. */
  setTheme: (theme: ThemeChoice, origin?: Origin) => void;
  setPalette: (palette: PaletteChoice, origin?: Origin) => void;
  setMotion: (motion: MotionLevel) => void;
  setPetals: (on: boolean) => void;
  setAlerts: (on: boolean) => void;
}

// Keep in sync with the inline script in index.html, which applies these before first paint.
const STORAGE_KEY = "kiroku:prefs";
const DEFAULTS: Prefs = { theme: "system", palette: "washi", motion: "full", petals: true, alerts: false };

const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

function load(): Prefs {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Prefs>) };
  } catch {
    return DEFAULTS;
  }
}

function resolveTheme(theme: ThemeChoice): Resolved {
  if (theme === "system") return darkQuery().matches ? "dark" : "light";
  return theme;
}

/** Write the look onto <html> and sync the browser / Android status bar with it. */
function apply(resolved: Resolved, palette: PaletteId, motion: MotionLevel) {
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.palette = palette;
  root.dataset.motion = motion;
  const paper = getComputedStyle(root).getPropertyValue("--color-washi").trim();
  if (paper) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", paper);
  if (Capacitor.isNativePlatform()) {
    void SystemBars.setStyle({ style: resolved === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(
      () => undefined,
    );
  }
}

/** Run a visual change behind a circular ink-spread reveal (View Transitions), or instantly if unsupported. */
function spread(change: () => void, origin?: Origin) {
  const root = document.documentElement;
  if (!document.startViewTransition || prefersReducedMotion() || root.dataset.motion === "calm") {
    change();
    return;
  }
  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 0;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  root.classList.add("theme-switch");
  const t = document.startViewTransition(change);
  t.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 700, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => undefined);
  t.finished.finally(() => root.classList.remove("theme-switch"));
}

const Ctx = createContext<PrefsContext | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(load);
  const [systemDark, setSystemDark] = useState(() => darkQuery().matches);
  const resolved: Resolved = prefs.theme === "system" ? (systemDark ? "dark" : "light") : prefs.theme;
  const activePalette = resolvePalette(prefs.palette);
  const latest = useRef(prefs);
  latest.current = prefs;

  useEffect(() => {
    const mq = darkQuery();
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => apply(resolved, activePalette, prefs.motion), [resolved, activePalette, prefs.motion]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      /* storage unavailable: prefs last for this visit only */
    }
  }, [prefs]);

  /** Update prefs and repaint <html> synchronously inside the transition so the new look is captured. */
  const commit = useCallback((patch: Partial<Prefs>, origin?: Origin) => {
    const next = { ...latest.current, ...patch };
    spread(() => {
      flushSync(() => setPrefs((p) => ({ ...p, ...patch })));
      apply(resolveTheme(next.theme), resolvePalette(next.palette), next.motion);
    }, origin);
  }, []);

  const setTheme = useCallback<PrefsContext["setTheme"]>((theme, origin) => commit({ theme }, origin), [commit]);
  const setPalette = useCallback<PrefsContext["setPalette"]>(
    (palette, origin) => commit({ palette }, origin),
    [commit],
  );
  const setMotion = useCallback((motion: MotionLevel) => setPrefs((p) => ({ ...p, motion })), []);
  const setPetals = useCallback((petals: boolean) => setPrefs((p) => ({ ...p, petals })), []);
  const setAlerts = useCallback((alerts: boolean) => setPrefs((p) => ({ ...p, alerts })), []);

  const value = useMemo(
    () => ({ ...prefs, resolved, activePalette, setTheme, setPalette, setMotion, setPetals, setAlerts }),
    [prefs, resolved, activePalette, setTheme, setPalette, setMotion, setPetals, setAlerts],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePrefs must be used inside <PrefsProvider>");
  return ctx;
}
