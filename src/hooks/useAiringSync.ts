import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { usePrefs } from "../context/prefs";
import { onAlertTap, scheduleAlerts, syncAiring } from "../lib/airing";

/** Keeps airing info fresh (on open and when the app comes back to the foreground) and reschedules alerts. */
export function useAiringSync() {
  const { alerts } = usePrefs();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    const run = (force = false) =>
      syncAiring(force)
        .then((list) => {
          if (!cancelled && alerts) return scheduleAlerts(list);
        })
        .catch(() => undefined); // offline: badges use the last known data

    void run(alerts);
    const onVisible = () => document.visibilityState === "visible" && void run();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [alerts]);

  useEffect(() => {
    let stop: (() => void) | undefined;
    void onAlertTap((path) => navigate(path, { viewTransition: true })).then((s) => (stop = s));
    return () => stop?.();
  }, [navigate]);
}
