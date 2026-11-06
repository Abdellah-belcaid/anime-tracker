import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLibrary } from "../context/library";
import { useAniList } from "../hooks/useAniList";
import { useDebounce } from "../hooks/useDebounce";
import { SEARCH_QUERY, toAnimeList, type SearchData } from "../api/queries";
import { displayTitle } from "../lib/format";
import { STATUS_META } from "../lib/status";
import { IconSearch } from "./Icons";
import Modal from "./Modal";
import { clearSearches, recentSearches, rememberSearch } from "../lib/recent";

interface Item {
  key: string;
  label: string;
  hint: string;
  jp?: string;
  image?: string;
  to: string;
  /** Search term this item stands for (recent / "see all"). */
  search?: string;
}

const QUICK_GENRES = ["Action", "Romance", "Fantasy", "Slice of Life", "Psychological", "Comedy", "Sci-Fi", "Mystery"];

const PAGES: Item[] = [
  { key: "p-home", label: "Home", hint: "Page", jp: "家", to: "/" },
  { key: "p-browse", label: "Browse", hint: "Page", jp: "探", to: "/browse" },
  { key: "p-schedule", label: "Schedule", hint: "Page", jp: "放送", to: "/schedule" },
  { key: "p-library", label: "Library", hint: "Page", jp: "本棚", to: "/library" },
  { key: "p-new", label: "New episodes", hint: "Library", jp: "新", to: "/library?status=new" },
  { key: "p-journal", label: "Journal", hint: "Page", jp: "日誌", to: "/journal" },
  { key: "p-stamps", label: "Seal book", hint: "Page", jp: "御朱印", to: "/stamps" },
  { key: "p-tiers", label: "Tier list", hint: "Page", jp: "番付", to: "/tiers" },
  { key: "p-review", label: "Year in review", hint: "Page", jp: "年鑑", to: "/review" },
  { key: "p-tonight", label: "What to watch tonight", hint: "Library", jp: "今夜", to: "/library?tonight=1" },
  { key: "p-settings", label: "Settings and themes", hint: "Page", jp: "設定", to: "/settings" },
  { key: "p-backup", label: "Backup and restore", hint: "Page", jp: "保存", to: "/backup" },
  { key: "p-about", label: "About and credits", hint: "Page", jp: "紹介", to: "/about" },
];

/** ⌘K / Ctrl+K: jump to any page, any show on your shelf, or any anime on AniList. */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("kiroku:search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("kiroku:search", onOpen);
    };
  }, []);

  return open ? <Palette onClose={() => setOpen(false)} /> : null;
}

function Palette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { list } = useLibrary();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const debounced = useDebounce(q.trim(), 300);
  const remote = useAniList<SearchData>(debounced.length >= 2 ? SEARCH_QUERY : null, {
    page: 1,
    search: debounced,
    sort: ["SEARCH_MATCH"],
  });

  const [recent, setRecent] = useState(recentSearches);

  const items = useMemo(() => {
    const f = q.trim().toLowerCase();
    const pages = PAGES.filter((p) => !f || p.label.toLowerCase().includes(f));
    if (!f) {
      const past: Item[] = recent.map((term) => ({
        key: `r-${term}`,
        label: term,
        hint: "Recent search",
        jp: "履歴",
        to: `/browse?q=${encodeURIComponent(term)}`,
        search: term,
      }));
      return [...past, ...pages];
    }
    const shelf: Item[] = f
      ? list
          .filter((e) => [e.title, e.title_english, e.title_japanese].some((t) => t?.toLowerCase().includes(f)))
          .slice(0, 5)
          .map((e) => ({
            key: `s-${e.id}`,
            label: displayTitle(e),
            hint: `${STATUS_META[e.status].short} · ep ${e.progress}`,
            image: e.image,
            to: `/anime/${e.id}`,
          }))
      : [];
    const onShelf = new Set(shelf.map((s) => s.to));
    const found: Item[] = toAnimeList(remote.data?.Page.media)
      .slice(0, 6)
      .map((a) => ({
        key: `a-${a.id}`,
        label: displayTitle(a),
        hint: [a.type, a.year].filter(Boolean).join(" · ") || "AniList",
        image: a.imageMd,
        to: `/anime/${a.id}`,
      }))
      .filter((i) => !onShelf.has(i.to));
    const all: Item = {
      key: "all",
      label: `See all results for “${q.trim()}”`,
      hint: "Browse",
      jp: "探",
      to: `/browse?q=${encodeURIComponent(q.trim())}`,
      search: q.trim(),
    };
    return [...shelf, ...found, ...(q.trim().length >= 2 ? [all] : []), ...pages];
  }, [q, list, remote.data, recent]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => input.current?.focus(), []);

  function go(item: Item | undefined) {
    if (!item) return;
    // Remember what was searched for when it led somewhere.
    if (item.search) rememberSearch(item.search);
    else if (q.trim().length >= 2 && !item.key.startsWith("p-")) rememberSearch(q);
    onClose();
    navigate(item.to, { viewTransition: true });
  }

  return (
    <Modal onClose={onClose} label="Search" className="max-w-xl self-start sm:mt-[12vh]" bare>
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl border border-line bg-kinu shadow-[0_40px_90px_-30px_rgb(34_32_28/0.5)] max-sm:h-[calc(100dvh-2rem)]">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <IconSearch size={18} className="text-mute" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") return go(items[active]);
              const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              setActive((a) => Math.min(items.length - 1, Math.max(0, a + step)));
            }}
            placeholder="Search anime or jump to a page…"
            aria-label="Search"
            className="h-14 flex-1 bg-transparent pr-10 text-base outline-none placeholder:text-mute"
          />
        </div>
        {!q.trim() && (
          <div className="border-b border-line px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="eyebrow">Explore a genre</p>
              {recent.length > 0 && (
                <button
                  onClick={() => {
                    clearSearches();
                    setRecent([]);
                  }}
                  className="text-xs text-mute hover:text-shu"
                >
                  Clear history
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_GENRES.map((g) => (
                <button
                  key={g}
                  onClick={() =>
                    go({ key: `g-${g}`, label: g, hint: "", to: `/browse?genre=${encodeURIComponent(g)}` })
                  }
                  className="chip transition hover:border-sumi hover:text-sumi active:scale-95"
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        )}
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 sm:max-h-[60vh]" role="listbox">
          {items.map((item, i) => (
            <li key={item.key} role="option" aria-selected={i === active}>
              <button
                onMouseEnter={() => setActive(i)}
                onClick={() => go(item)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${i === active ? "bg-paper" : ""}`}
              >
                {item.image ? (
                  <img src={item.image} alt="" className="h-10 w-7 shrink-0 rounded object-cover" />
                ) : (
                  <span className="grid h-10 w-7 shrink-0 place-items-center font-serif text-xs text-shu">
                    {item.jp}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 text-sm">{item.label}</span>
                  <span className="text-xs text-mute">{item.hint}</span>
                </span>
                {i === active && <kbd className="rounded border border-line px-1.5 text-[0.65rem] text-mute">↵</kbd>}
              </button>
            </li>
          ))}
          {debounced.length >= 2 && remote.loading && (
            <li className="px-3 py-2 text-xs text-mute">Searching AniList…</li>
          )}
        </ul>
      </div>
    </Modal>
  );
}
