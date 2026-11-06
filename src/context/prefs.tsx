import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { prefersReducedMotion } from "../lib/motion";

export type ThemeChoice = "light" | "dark" | "system";
type Resolved = "light" | "dark";

interface Prefs {
  theme: ThemeChoice;
  /** Seasonal particles on the home hero (petals, leaves, snow, fireflies). Key kept as "petals" for old saves. */
  petals: boolean;
  /** New-episode phone notifications (Android app only). */
  alerts: boolean;
}

interface PrefsContext extends Prefs {
  resolved: Resolved;
  /** Pass the click origin to spread the new theme out from that point. */
  setTheme: (theme: ThemeChoice, origin?: { x: number; y: number }) => void;
  setPetals: (on: boolean) => void;
  setAlerts: (on: boolean) => void;
}

// Keep in sync with the inline script in index.html, which applies the theme before first paint.
const STORAGE_KEY = "kiroku:prefs";
const DEFAULTS: Prefs = { theme: "system", petals: true, alerts: false };
const THEME_COLOR: Record<Resolved, string> = { light: "#f7f4ee", dark: "#14120f" };

const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

function load(): Prefs {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Prefs>) };
  } catch {
    return DEFAULTS;
  }
}

function resolve(theme: ThemeChoice): Resolved {
  if (theme === "system") return darkQuery().matches ? "dark" : "light";
  return theme;
}

function apply(resolved: Resolved) {
  document.documentElement.dataset.theme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[resolved]);
  // In the Android app, keep status bar icons readable against the page.
  if (Capacitor.isNativePlatform()) {
    void SystemBars.setStyle({ style: resolved === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(
      () => undefined,
    );
  }
}

const Ctx = createContext<PrefsContext | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(load);
  const [systemDark, setSystemDark] = useState(() => darkQuery().matches);
  const resolved: Resolved = prefs.theme === "system" ? (systemDark ? "dark" : "light") : prefs.theme;

  useEffect(() => {
    const mq = darkQuery();
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => apply(resolved), [resolved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      /* storage unavailable: prefs last for this visit only */
    }
  }, [prefs]);

  const setTheme = useCallback<PrefsContext["setTheme"]>((theme, origin) => {
    const update = () => flushSync(() => setPrefs((p) => ({ ...p, theme })));
    const changes = resolve(theme) !== document.documentElement.dataset.theme;

    if (!changes || !document.startViewTransition || prefersReducedMotion()) {
      update();
      return;
    }

    const root = document.documentElement;
    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 0;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.classList.add("theme-switch");
    const transition = document.startViewTransition(() => {
      update();
      apply(resolve(theme));
    });
    transition.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => undefined);
    transition.finished.finally(() => root.classList.remove("theme-switch"));
  }, []);

  const setPetals = useCallback((petals: boolean) => setPrefs((p) => ({ ...p, petals })), []);
  const setAlerts = useCallback((alerts: boolean) => setPrefs((p) => ({ ...p, alerts })), []);

  const value = useMemo(
    () => ({ ...prefs, resolved, setTheme, setPetals, setAlerts }),
    [prefs, resolved, setTheme, setPetals, setAlerts],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePrefs must be used inside <PrefsProvider>");
  return ctx;
}
