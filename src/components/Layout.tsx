import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import { Hanko } from "./Brand";
import DisplayMenu from "./DisplayMenu";
import KatanaSlash from "./KatanaSlash";
import StampWatcher from "./StampWatcher";
import CommandPalette from "./CommandPalette";
import { useAiringSync } from "../hooks/useAiringSync";
import { IconBook, IconCalendar, IconChart, IconCompass, IconHome, IconSearch } from "./Icons";
import { useLibrary } from "../context/library";
import { useScrollHide } from "../hooks/useScrollHide";
import { useRipple } from "../hooks/useRipple";
import { tap } from "../lib/haptics";
import { openSearch, rememberSearch } from "../lib/recent";
import { unwatchedCount } from "../lib/stats";

const NAV = [
  { to: "/", label: "Home", jp: "家", icon: IconHome, end: true },
  { to: "/browse", label: "Browse", jp: "探す", icon: IconCompass },
  { to: "/schedule", label: "Schedule", jp: "放送", icon: IconCalendar },
  { to: "/library", label: "Library", jp: "本棚", icon: IconBook },
  { to: "/journal", label: "Journal", jp: "日誌", icon: IconChart },
];

function HeaderSearch() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pathname === "/browse") setQ(new URLSearchParams(search).get("q") ?? "");
  }, [pathname, search]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(t.tagName)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    rememberSearch(q);
    navigate(q.trim() ? `/browse?q=${encodeURIComponent(q.trim())}` : "/browse", { viewTransition: true });
    input.current?.blur();
  }

  return (
    <form onSubmit={submit} className="relative ml-auto hidden w-full max-w-[17rem] min-w-0 sm:block" role="search">
      <IconSearch size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mute" />
      <input
        ref={input}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search anime"
        aria-label="Search anime"
        className="field h-10 py-0 pr-10 pl-10"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-line px-1.5 text-[0.65rem] text-mute sm:block">
        /
      </kbd>
    </form>
  );
}

export default function Layout() {
  const location = useLocation();
  const { list } = useLibrary();
  const watching = list.filter((e) => e.status === "watching").length;
  const fresh = list.filter((e) => unwatchedCount(e) > 0).length;
  const chromeHidden = useScrollHide();
  const activeTab = NAV.findIndex((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)));
  useAiringSync();
  useRipple();

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollRestoration />
      {/* Solid strips behind the phone's status bar and navigation buttons, so content never shows through them
          when the header and tab bar slide away. Zero height in normal browsers. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-50 bg-washi"
        style={{ height: "var(--sat)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[35] bg-washi/95 backdrop-blur md:hidden"
        style={{ height: "var(--sab)" }}
      />
      <KatanaSlash />
      <StampWatcher />
      <CommandPalette />
      <header
        className={`safe-top sticky top-0 z-40 border-b border-line/70 bg-washi/85 backdrop-blur-md transition-transform duration-300 md:translate-y-0 ${
          chromeHidden ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <div className="shell flex h-16 items-center gap-3 sm:gap-6">
          <Link to="/" viewTransition className="group flex shrink-0 items-center gap-2.5">
            <span className="transition duration-500 group-hover:rotate-[-8deg]">
              <Hanko />
            </span>
            <span className="leading-none">
              <span className="block font-serif text-[1.15rem] font-semibold tracking-wide">Kiroku</span>
              <span className="mt-0.5 hidden text-[0.6rem] tracking-[0.3em] text-mute uppercase sm:block">
                Anime notebook
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.slice(1).map((n) => (
              <NavLink
                viewTransition
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `relative rounded-full px-3.5 py-2 text-sm transition ${
                    isActive ? "text-sumi" : "text-sumi-2/80 hover:text-sumi"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {n.label}
                    {n.to === "/library" &&
                      (fresh > 0 ? (
                        <span
                          title={`${fresh} with new episodes`}
                          className="ml-1.5 rounded-full bg-shu px-1.5 text-[0.65rem] text-snow tabular-nums"
                        >
                          新{fresh}
                        </span>
                      ) : (
                        watching > 0 && (
                          <span className="ml-1.5 rounded-full bg-ai-soft px-1.5 text-[0.65rem] text-ai tabular-nums">
                            {watching}
                          </span>
                        )
                      ))}
                    <span
                      className={`absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-shu transition duration-300 ${
                        isActive ? "scale-100 opacity-100" : "scale-0 opacity-0"
                      }`}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <HeaderSearch />
          <button
            onClick={() => {
              tap();
              openSearch();
            }}
            aria-label="Search"
            className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line bg-kinu text-sumi-2 transition active:scale-90 sm:hidden"
          >
            <IconSearch size={17} />
          </button>
          <DisplayMenu />
        </div>
      </header>

      <main key={location.pathname} className="flex-1 animate-fade-in">
        <Outlet />
      </main>

      <footer className="relative mt-24 border-t border-line pb-[calc(var(--sab)+6.5rem)] md:pb-0">
        <div className="seigaiha absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)] opacity-50" />
        <div className="shell relative flex flex-col gap-4 py-10 text-sm text-mute md:flex-row md:items-center md:justify-between md:gap-6">
          <div className="flex items-center gap-3">
            <Hanko size={24} />
            <span className="font-serif text-sumi-2">記録 · Kiroku</span>
          </div>
          <p className="max-w-xl text-xs leading-relaxed md:text-right">
            Data and images from{" "}
            <a
              href="https://anilist.co"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-line underline-offset-4 hover:text-sumi"
            >
              AniList
            </a>
            . Titles and artwork belong to their owners. Not affiliated with AniList or any studio. Your library stays
            on this device.{" "}
            <Link to="/about" className="underline decoration-line underline-offset-4 hover:text-sumi">
              About and credits
            </Link>
          </p>
        </div>
      </footer>

      {/* Mobile tab bar: floating, with a sliding ink indicator */}
      <nav
        aria-label="Main"
        style={{ paddingBottom: "calc(var(--sab) + 0.5rem)" }}
        className={`fixed inset-x-0 bottom-0 z-40 px-3 transition-transform duration-300 md:hidden ${
          chromeHidden ? "translate-y-[calc(100%-0.5rem)]" : "translate-y-0"
        }`}
      >
        <div className="relative grid grid-cols-5 rounded-2xl border border-line/80 bg-kinu/90 p-1 shadow-[0_18px_40px_-18px_rgb(34_32_28/0.45)] backdrop-blur-xl">
          <span
            aria-hidden
            className="absolute top-1 bottom-1 left-1 rounded-xl bg-shu-soft transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: "calc((100% - 0.5rem) / 5)",
              transform: `translateX(${Math.max(0, activeTab) * 100}%)`,
              opacity: activeTab < 0 ? 0 : 1,
            }}
          />
          {NAV.map((n, i) => {
            const on = i === activeTab;
            return (
              <NavLink
                viewTransition
                key={n.to}
                to={n.to}
                end={n.end}
                onClick={() => tap()}
                className={`relative flex flex-col items-center gap-0.5 rounded-xl py-2 text-[0.62rem] transition active:scale-90 ${
                  on ? "text-shu" : "text-mute"
                }`}
              >
                <span
                  className={`relative transition-transform duration-300 ${on ? "-translate-y-0.5 scale-110" : ""}`}
                >
                  <n.icon size={20} />
                  {n.to === "/library" && fresh > 0 && (
                    <span className="absolute -top-0.5 -right-1 h-2 w-2 animate-pulse rounded-full bg-shu ring-2 ring-kinu" />
                  )}
                </span>
                <span className={on ? "font-medium" : ""}>{n.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
