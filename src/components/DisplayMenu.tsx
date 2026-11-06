import { useCallback, useRef, useState, type MouseEvent } from "react";
import { usePrefs, type ThemeChoice } from "../context/prefs";
import { useDismiss } from "../hooks/useDismiss";
import Switch from "./Switch";
import { Link } from "react-router-dom";
import { lastBackupAt } from "../db/library";
import { useToast } from "../context/toast";
import { alertsSupported, disableAlerts, enableAlerts } from "../lib/airing";
import { IconAuto, IconMoon, IconSun } from "./Icons";

const THEMES: { value: ThemeChoice; label: string; jp: string; icon: typeof IconSun }[] = [
  { value: "light", label: "Light", jp: "昼", icon: IconSun },
  { value: "dark", label: "Dark", jp: "夜", icon: IconMoon },
  { value: "system", label: "Auto", jp: "自動", icon: IconAuto },
];

/** Header button with theme and motion preferences. */
export default function DisplayMenu() {
  const { theme, resolved, petals, alerts, setTheme, setPetals, setAlerts } = usePrefs();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const toast = useToast();
  useDismiss(ref, open, close);

  async function toggleAlerts(on: boolean) {
    if (!on) {
      await disableAlerts();
      setAlerts(false);
      return;
    }
    const granted = await enableAlerts();
    setAlerts(granted);
    toast(
      granted ? "Alerts on. You'll hear when a new episode airs." : "Notifications are blocked in Android settings.",
    );
  }

  const choose = (value: ThemeChoice) => (e: MouseEvent) => setTheme(value, { x: e.clientX, y: e.clientY });
  const Current = resolved === "dark" ? IconMoon : IconSun;

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Display settings"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-kinu text-sumi-2 transition hover:border-sumi-2/30 hover:text-sumi"
      >
        <Current size={17} key={resolved} className="animate-pop" />
      </button>

      {open && (
        <div className="absolute top-12 right-0 z-50 w-64 origin-top-right animate-pop rounded-2xl border border-line bg-kinu p-3 shadow-[0_24px_60px_-24px_rgb(34_32_28/0.45)]">
          <p className="eyebrow px-1 pb-2">Theme</p>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-paper p-1">
            {THEMES.map(({ value, label, jp, icon: Icon }) => {
              const on = theme === value;
              return (
                <button
                  key={value}
                  onClick={choose(value)}
                  aria-pressed={on}
                  className={`flex flex-col items-center gap-1 rounded-lg py-2 text-xs transition ${
                    on ? "bg-kinu text-sumi shadow-sm" : "text-mute hover:text-sumi"
                  }`}
                >
                  <Icon size={16} />
                  <span>
                    {label} <span className="font-serif text-[0.65rem] text-mute">{jp}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <Switch checked={petals} onChange={setPetals} className="mt-3 flex w-full justify-between px-1 py-2">
            <span>
              Seasonal particles <span className="font-serif text-xs text-mute">季</span>
            </span>
          </Switch>
          {alertsSupported() && (
            <Switch checked={alerts} onChange={toggleAlerts} className="flex w-full justify-between px-1 py-2">
              <span>
                New-episode alerts <span className="font-serif text-xs text-mute">通知</span>
              </span>
            </Switch>
          )}
          <Link
            to="/backup"
            viewTransition
            onClick={close}
            className="mt-2 flex items-center justify-between rounded-xl border-t border-line px-1 pt-3 pb-1 text-sm text-sumi-2 hover:text-sumi"
          >
            <span>
              Backup and restore <span className="font-serif text-xs text-mute">保存</span>
            </span>
            <span className="text-xs text-mute">{lastBackupAt() ? "→" : "Not backed up"}</span>
          </Link>
          <p className="mt-2 px-1 text-[0.7rem] text-mute">
            Press <kbd className="rounded border border-line px-1">Ctrl</kbd>{" "}
            <kbd className="rounded border border-line px-1">K</kbd> anywhere to jump.
          </p>
        </div>
      )}
    </div>
  );
}
