import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { usePrefs, type MotionLevel, type ThemeChoice } from "../context/prefs";
import { useToast } from "../context/toast";
import { PALETTES, resolvePalette, type PaletteChoice, type PaletteId } from "../lib/palettes";
import { alertsSupported, disableAlerts, enableAlerts } from "../lib/airing";
import { lastBackupAt } from "../db/library";
import { timeAgo } from "../lib/format";
import { tap } from "../lib/haptics";
import { APP_VERSION } from "../lib/version";
import Switch from "../components/Switch";
import { Hanko } from "../components/Brand";
import { IconArrowRight, IconAuto, IconCheck, IconMoon, IconSun } from "../components/Icons";

const MODES: { value: ThemeChoice; label: string; jp: string; icon: typeof IconSun }[] = [
  { value: "light", label: "Light", jp: "昼", icon: IconSun },
  { value: "dark", label: "Dark", jp: "夜", icon: IconMoon },
  { value: "system", label: "Auto", jp: "自動", icon: IconAuto },
];

function Section({ jp, title, children, note }: { jp: string; title: string; children: ReactNode; note?: string }) {
  return (
    <section className="reveal">
      <h2 className="mb-1 flex items-baseline gap-3 font-serif text-2xl">
        <span className="text-sm text-shu">{jp}</span>
        {title}
      </h2>
      {note && <p className="mb-5 text-sm text-mute">{note}</p>}
      {!note && <div className="mb-5" />}
      {children}
    </section>
  );
}

/** A tiny live mock of the app painted in one palette (the CSS variables are scoped by data-palette). */
function ThemePreview({ id }: { id: PaletteId }) {
  return (
    <div data-palette={id} className="relative h-36 overflow-hidden rounded-xl bg-washi p-3 ring-1 ring-line">
      <div className="seigaiha absolute inset-x-0 bottom-0 h-12 [mask-image:linear-gradient(to_top,black,transparent)] opacity-60" />
      <div
        className="absolute -top-8 -right-8 h-28 w-28 rounded-full opacity-25 blur-2xl"
        style={{ background: "var(--palette-glow)" }}
      />
      <div className="relative flex items-center gap-1.5">
        <span className="grid h-4 w-4 place-items-center rounded-[4px] bg-shu font-serif text-[0.5rem] text-snow">
          記
        </span>
        <span className="h-1.5 w-10 rounded-full bg-sumi/70" />
        <span className="ml-auto h-3 w-3 rounded-full border border-line bg-kinu" />
      </div>
      <p className="relative mt-3 font-serif text-sm leading-tight text-sumi">
        Keep the <span className="text-shu">stories</span>
      </p>
      <div className="relative mt-2.5 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-11 w-8 rounded-[3px] bg-paper ring-1 ring-line"
            style={{ opacity: 1 - i * 0.15 }}
          />
        ))}
        <div className="ml-1 flex flex-1 flex-col justify-center gap-1.5">
          <span className="h-1.5 w-full rounded-full bg-sumi-2/40" />
          <span className="h-1.5 w-2/3 rounded-full bg-mute/40" />
          <span className="mt-1 h-3.5 w-12 rounded-full bg-shu" />
        </div>
      </div>
      <span
        className="absolute right-2.5 bottom-2 h-2 w-2 rounded-full"
        style={{ background: "var(--color-sakura)" }}
      />
    </div>
  );
}

/** 設定 Settings: theme gallery, mode, motion, alerts, data and app info. */
export default function Settings() {
  const prefs = usePrefs();
  const toast = useToast();
  const origin = (e: MouseEvent) => ({ x: e.clientX, y: e.clientY });

  const choosePalette = (p: PaletteChoice) => (e: MouseEvent) => {
    tap(12);
    prefs.setPalette(p, origin(e));
  };

  async function toggleAlerts(on: boolean) {
    if (!on) {
      await disableAlerts();
      prefs.setAlerts(false);
      return;
    }
    const granted = await enableAlerts();
    prefs.setAlerts(granted);
    toast(
      granted ? "Alerts on. You'll hear when a new episode airs." : "Notifications are blocked in Android settings.",
    );
  }

  const last = lastBackupAt();
  const seasonal = resolvePalette("seasonal");

  return (
    <div className="shell max-w-4xl py-12">
      <header className="animate-fade-up">
        <p className="eyebrow">設定 · Settings</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Make it yours</h1>
        <p className="mt-2 text-sm text-mute">Themes, motion and notifications. Saved on this device.</p>
      </header>

      <div className="mt-12 space-y-14">
        <Section
          jp="色"
          title="Theme"
          note="Every theme has a light and a dark side. Tap one to see it spread across the app."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {PALETTES.map((p, i) => {
              const on = prefs.palette === p.id;
              return (
                <button
                  key={p.id}
                  onClick={choosePalette(p.id)}
                  aria-pressed={on}
                  data-ripple
                  className={`group relative animate-fade-up overflow-hidden rounded-2xl border p-2 text-left transition duration-300 hover:-translate-y-1 active:scale-[0.98] ${
                    on
                      ? "border-shu bg-shu-soft/40 shadow-[0_18px_40px_-24px_var(--color-shu)]"
                      : "border-line bg-kinu/70 hover:border-sumi-2/30"
                  }`}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <ThemePreview id={p.id} />
                  <div className="flex items-start gap-2 px-1 pt-2.5 pb-1">
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-lg leading-tight">
                        {p.name} <span className="text-sm text-mute">{p.jp}</span>
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-mute">{p.mood}</p>
                    </div>
                    {on && (
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-shu font-serif text-sm text-shu"
                        style={{ animation: "seal-in 0.45s cubic-bezier(0.22,1,0.36,1) both" }}
                      >
                        {p.kanji}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            onClick={choosePalette("seasonal")}
            aria-pressed={prefs.palette === "seasonal"}
            data-ripple
            className={`relative mt-3 flex w-full items-center gap-4 overflow-hidden rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
              prefs.palette === "seasonal"
                ? "border-shu bg-shu-soft/40"
                : "border-line bg-kinu/70 hover:border-sumi-2/30"
            }`}
          >
            <div className="flex -space-x-2">
              {(["sakura", "matcha", "kitsune", "yuki"] as const).map((id) => (
                <span
                  key={id}
                  data-palette={id}
                  className={`h-8 w-8 rounded-full border-2 border-kinu bg-shu ${id === seasonal ? "ring-2 ring-sumi-2/40" : ""}`}
                />
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-lg">
                Seasonal <span className="text-sm text-mute">季節</span>
              </p>
              <p className="text-xs text-mute">
                Changes with the real season: Sakura in spring, Matcha in summer, Kitsunebi in autumn, Yuki in winter.
                Now: {PALETTES.find((p) => p.id === seasonal)!.name}.
              </p>
            </div>
            {prefs.palette === "seasonal" && <IconCheck size={18} className="text-shu" />}
          </button>
        </Section>

        <Section jp="昼夜" title="Light or dark">
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-1.5">
            {MODES.map(({ value, label, jp, icon: Icon }) => {
              const on = prefs.theme === value;
              return (
                <button
                  key={value}
                  onClick={(e) => {
                    tap();
                    prefs.setTheme(value, origin(e));
                  }}
                  aria-pressed={on}
                  data-ripple
                  className={`relative flex flex-col items-center gap-1 overflow-hidden rounded-xl py-3 text-sm transition ${
                    on ? "bg-kinu text-sumi shadow-sm" : "text-mute hover:text-sumi"
                  }`}
                >
                  <Icon size={20} />
                  <span>
                    {label} <span className="font-serif text-xs text-mute">{jp}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section jp="動き" title="Motion">
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["full", "Full", "動", "Katana page cuts, particles, shoji doors, tilting posters and every flourish."],
                ["calm", "Calm", "静", "Quiet fades only. Feedback stays (stamps, progress), decoration goes."],
              ] as [MotionLevel, string, string, string][]
            ).map(([value, label, jp, body]) => {
              const on = prefs.motion === value;
              return (
                <button
                  key={value}
                  onClick={() => {
                    tap();
                    prefs.setMotion(value);
                  }}
                  aria-pressed={on}
                  data-ripple
                  className={`relative flex items-start gap-3 overflow-hidden rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
                    on ? "border-shu bg-shu-soft/40" : "border-line bg-kinu/70 hover:border-sumi-2/30"
                  }`}
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-serif text-lg ${on ? "bg-shu text-snow" : "bg-paper text-mute"}`}
                  >
                    {jp}
                  </span>
                  <span>
                    <span className="block font-medium">{label}</span>
                    <span className="text-xs leading-snug text-mute">{body}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <Switch
            checked={prefs.petals}
            onChange={prefs.setPetals}
            className="mt-4 flex w-full justify-between rounded-2xl border border-line bg-kinu/70 px-4 py-3"
          >
            <span>
              Particles on the home page <span className="font-serif text-xs text-mute">季</span>
              <span className="block text-xs text-mute">
                Each theme has its own: petals, fireflies, maple leaves or snow.
              </span>
            </span>
          </Switch>
        </Section>

        {alertsSupported() && (
          <Section jp="通知" title="Notifications">
            <Switch
              checked={prefs.alerts}
              onChange={toggleAlerts}
              className="flex w-full justify-between rounded-2xl border border-line bg-kinu/70 px-4 py-3"
            >
              <span>
                New-episode alerts
                <span className="block text-xs text-mute">A notification when a show you're watching airs.</span>
              </span>
            </Switch>
          </Section>
        )}

        <Section jp="保存" title="Your data">
          <div className="grid gap-2 sm:grid-cols-2">
            <Link
              to="/backup"
              viewTransition
              data-ripple
              className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-kinu/70 p-4 transition hover:border-sumi-2/30"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-shu font-serif text-snow">保</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Backup and restore</span>
                <span className="text-xs text-mute">{last ? `Last backup ${timeAgo(last)}` : "No backup yet"}</span>
              </span>
              <IconArrowRight size={16} className="text-mute transition group-hover:translate-x-1" />
            </Link>
            <Link
              to="/library"
              viewTransition
              data-ripple
              className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-kinu/70 p-4 transition hover:border-sumi-2/30"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-paper font-serif text-shu">移</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Import from AniList or MAL</span>
                <span className="text-xs text-mute">From your Library's Import button</span>
              </span>
              <IconArrowRight size={16} className="text-mute transition group-hover:translate-x-1" />
            </Link>
          </div>
        </Section>

        <Section jp="情報" title="About">
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-kinu/70 p-4">
            <Hanko size={40} />
            <div className="min-w-0 flex-1">
              <p className="font-serif text-lg">Kiroku 記録</p>
              <p className="text-xs text-mute">Version {APP_VERSION} · data from AniList · made for you</p>
            </div>
            <Link to="/about" viewTransition className="btn btn-line">
              Credits and privacy
            </Link>
          </div>
        </Section>
      </div>
    </div>
  );
}
