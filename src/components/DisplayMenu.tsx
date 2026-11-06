import { useCallback, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { usePrefs, type ThemeChoice } from "../context/prefs";
import { useDismiss } from "../hooks/useDismiss";
import { PALETTES, type PaletteChoice } from "../lib/palettes";
import { lastBackupAt } from "../db/library";
import { tap } from "../lib/haptics";
import { IconArrowRight, IconAuto, IconMoon, IconSun } from "./Icons";

const MODES: { value: ThemeChoice; label: string; jp: string; icon: typeof IconSun }[] = [
  { value: "light", label: "Light", jp: "昼", icon: IconSun },
  { value: "dark", label: "Dark", jp: "夜", icon: IconMoon },
  { value: "system", label: "Auto", jp: "自動", icon: IconAuto },
];

/** Header quick menu: light/dark, theme swatches, and the way into full Settings. */
export default function DisplayMenu() {
  const { theme, palette, resolved, setTheme, setPalette } = usePrefs();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const at = (e: MouseEvent) => ({ x: e.clientX, y: e.clientY });
  const chooseMode = (value: ThemeChoice) => (e: MouseEvent) => {
    tap();
    setTheme(value, at(e));
  };
  const choosePalette = (value: PaletteChoice) => (e: MouseEvent) => {
    tap(12);
    setPalette(value, at(e));
  };
  const Current = resolved === "dark" ? IconMoon : IconSun;

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Display settings"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-kinu text-sumi-2 transition hover:border-sumi-2/30 hover:text-sumi active:scale-90"
      >
        <Current size={17} key={resolved} className="animate-pop" />
      </button>

      {open && (
        <div className="absolute top-12 right-0 z-50 w-72 origin-top-right animate-pop rounded-2xl border border-line bg-kinu p-3 shadow-[0_24px_60px_-24px_rgb(34_32_28/0.45)]">
          <p className="eyebrow px-1 pb-2">Mode</p>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-paper p-1">
            {MODES.map(({ value, label, jp, icon: Icon }) => {
              const on = theme === value;
              return (
                <button
                  key={value}
                  onClick={chooseMode(value)}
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

          <p className="eyebrow px-1 pt-4 pb-2">Theme</p>
          <div className="flex flex-wrap gap-2 px-1">
            {PALETTES.map((p) => {
              const on = palette === p.id;
              return (
                <button
                  key={p.id}
                  onClick={choosePalette(p.id)}
                  aria-label={`${p.name} theme`}
                  aria-pressed={on}
                  title={`${p.name} ${p.jp}`}
                  data-palette={p.id}
                  className={`grid h-9 w-9 place-items-center rounded-full bg-washi font-serif text-xs text-shu ring-1 ring-line transition hover:scale-110 active:scale-95 ${
                    on ? "ring-2 ring-shu ring-offset-2 ring-offset-kinu" : ""
                  }`}
                >
                  {p.kanji}
                </button>
              );
            })}
            <button
              onClick={choosePalette("seasonal")}
              aria-label="Seasonal theme"
              aria-pressed={palette === "seasonal"}
              title="Seasonal 季節"
              className={`grid h-9 w-9 place-items-center rounded-full bg-paper font-serif text-xs text-sumi-2 ring-1 ring-line transition hover:scale-110 active:scale-95 ${
                palette === "seasonal" ? "ring-2 ring-shu ring-offset-2 ring-offset-kinu" : ""
              }`}
            >
              季
            </button>
          </div>

          <div className="mt-3 border-t border-line pt-2">
            <Link
              to="/settings"
              viewTransition
              onClick={close}
              className="flex items-center justify-between rounded-xl px-2 py-2 text-sm text-sumi-2 transition hover:bg-paper hover:text-sumi"
            >
              <span>
                All settings <span className="font-serif text-xs text-mute">設定</span>
              </span>
              <IconArrowRight size={15} />
            </Link>
            <Link
              to="/backup"
              viewTransition
              onClick={close}
              className="flex items-center justify-between rounded-xl px-2 py-2 text-sm text-sumi-2 transition hover:bg-paper hover:text-sumi"
            >
              <span>
                Backup and restore <span className="font-serif text-xs text-mute">保存</span>
              </span>
              <span className="text-xs text-mute">{lastBackupAt() ? "" : "Not backed up"}</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
