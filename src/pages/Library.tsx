import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLibrary } from "../context/library";
import type { LibraryEntry } from "../db/db";
import { STATUSES, STATUS_META, type WatchStatus } from "../lib/status";
import { CardGrid } from "../components/AnimeCard";
import { EntryRow, NewBadge, ProgressBar } from "../components/LibraryControls";
import { unwatchedCount } from "../lib/stats";
import Omikuji from "../components/Omikuji";
import Tonight from "../components/Tonight";
import ImportDialog from "../components/ImportDialog";
import FranchiseShelf from "../components/FranchiseShelf";
import CollectionsBar from "../components/CollectionsBar";
import BackupNudge from "../components/BackupNudge";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { EmptyState } from "../components/States";
import { Loader } from "../components/Brand";
import { IconGrid, IconHeart, IconList, IconPlus, IconSearch, IconUpload } from "../components/Icons";

type Tab = WatchStatus | "all" | "favorites" | "new";

const SORTS = {
  updated: { label: "Recently updated", fn: (a: LibraryEntry, b: LibraryEntry) => b.updatedAt - a.updatedAt },
  added: { label: "Recently added", fn: (a: LibraryEntry, b: LibraryEntry) => b.addedAt - a.addedAt },
  title: {
    label: "Title",
    fn: (a: LibraryEntry, b: LibraryEntry) => (a.title_english || a.title).localeCompare(b.title_english || b.title),
  },
  score: { label: "Your score", fn: (a: LibraryEntry, b: LibraryEntry) => (b.score ?? -1) - (a.score ?? -1) },
  progress: {
    label: "Progress",
    fn: (a: LibraryEntry, b: LibraryEntry) =>
      b.progress / (b.episodes || b.progress || 1) - a.progress / (a.episodes || a.progress || 1),
  },
} as const;

type SortKey = keyof typeof SORTS;

type ShelfView = "grid" | "list" | "franchise";
const VIEWS: ShelfView[] = ["grid", "list", "franchise"];

function readView(): ShelfView {
  try {
    const v = localStorage.getItem("kiroku:view") as ShelfView | null;
    return v && VIEWS.includes(v) ? v : "grid";
  } catch {
    return "grid";
  }
}

function ShelfCard({ entry, index }: { entry: LibraryEntry; index: number }) {
  const meta = STATUS_META[entry.status];
  return (
    <Link
      to={`/anime/${entry.id}`}
      viewTransition
      className="group block animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 18) * 30}ms` }}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-paper ring-1 ring-line/70 transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_22px_40px_-22px_rgb(34_32_28/0.55)]">
        <img
          src={entry.image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-[900ms] group-hover:scale-[1.045]"
        />
        <span
          className={`absolute top-2 left-2 rounded-full px-2 py-0.5 font-serif text-[0.68rem] ${meta.bg} ${meta.text}`}
        >
          {meta.jp}
        </span>
        {entry.favorite && (
          <span className="absolute top-2 right-2 grid h-6 w-6 place-items-center rounded-full bg-kinu/90 text-shu">
            <IconHeart size={13} filled />
          </span>
        )}
        <NewBadge entry={entry} className="absolute bottom-2 left-2" />
        {entry.score != null && (
          <span className="absolute right-2 bottom-2 grid h-8 w-8 place-items-center rounded-full bg-ink/85 font-serif text-sm text-snow backdrop-blur">
            {entry.score}
          </span>
        )}
      </div>
      <p className="mt-3 line-clamp-2 text-[0.88rem] leading-snug font-medium transition group-hover:text-shu">
        {entry.title_english || entry.title}
      </p>
      <div className="mt-2 flex items-center gap-2">
        <ProgressBar value={entry.progress} max={entry.episodes} className="flex-1" />
        <span className="text-[0.68rem] text-mute tabular-nums">
          {entry.progress}/{entry.episodes ?? "?"}
        </span>
      </div>
    </Link>
  );
}

export default function Library() {
  const { list, ready } = useLibrary();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("status") as Tab) || "all";
  const collectionId = Number(params.get("collection")) || null;
  const collection = useLiveQuery(() => (collectionId ? db.collections.get(collectionId) : undefined), [collectionId]);
  const [sort, setSort] = useState<SortKey>("updated");
  const [filter, setFilter] = useState("");
  const [view, setView] = useState<ShelfView>(readView);
  const [omikuji, setOmikuji] = useState(false);
  const [tonight, setTonight] = useState(() => new URLSearchParams(location.search).has("tonight"));
  const [importing, setImporting] = useState(false);

  function changeView(v: ShelfView) {
    setView(v);
    try {
      localStorage.setItem("kiroku:view", v);
    } catch {
      /* ignore */
    }
  }

  const counts = useMemo(() => {
    const c: Record<Tab, number> = {
      all: list.length,
      favorites: 0,
      new: 0,
      watching: 0,
      planned: 0,
      completed: 0,
      on_hold: 0,
      dropped: 0,
    };
    for (const e of list) {
      c[e.status]++;
      if (e.favorite) c.favorites++;
      if (unwatchedCount(e)) c.new++;
    }
    return c;
  }, [list]);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return list
      .filter((e) =>
        tab === "all"
          ? true
          : tab === "favorites"
            ? e.favorite
            : tab === "new"
              ? unwatchedCount(e) > 0
              : e.status === tab,
      )
      .filter((e) => !collection || collection.animeIds.includes(e.id))
      .filter((e) => !f || [e.title, e.title_english, e.title_japanese].some((t) => t?.toLowerCase().includes(f)))
      .sort(SORTS[sort].fn);
  }, [list, tab, filter, sort, collection]);

  function selectCollection(id: number | null) {
    const p = new URLSearchParams(params);
    if (id) p.set("collection", String(id));
    else p.delete("collection");
    setParams(p, { replace: true });
  }

  const tabs: { key: Tab; label: string; jp?: string }[] = [
    { key: "all", label: "All" },
    ...STATUSES.map((s) => ({ key: s, label: STATUS_META[s].short, jp: STATUS_META[s].jp })),
    { key: "favorites", label: "Favourites" },
    ...(counts.new ? [{ key: "new" as const, label: "New episodes", jp: "新" }] : []),
  ];

  if (!ready) return <Loader />;

  return (
    <div className="shell py-12">
      <header className="flex animate-fade-up flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">本棚 · Library</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Your shelf</h1>
          <p className="mt-2 text-sm text-mute">
            {list.length} {list.length === 1 ? "title" : "titles"} · saved in this browser
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setTonight(true)} className="btn btn-shu">
            <span className="font-serif">今夜</span> Tonight
          </button>
          <button onClick={() => setOmikuji(true)} className="btn btn-line">
            <span className="font-serif">籤</span> Omikuji
          </button>
          <Link to="/tiers" viewTransition className="btn btn-line">
            <span className="font-serif">番</span> Tier list
          </Link>
          <button onClick={() => setImporting(true)} className="btn btn-line">
            <IconUpload size={15} /> Import
          </button>
          <Link to="/browse" viewTransition className="btn btn-ink">
            <IconPlus size={16} /> Add anime
          </Link>
        </div>
      </header>
      <div className="mt-6">
        <BackupNudge />
      </div>
      {tonight && <Tonight onClose={() => setTonight(false)} />}
      {omikuji && <Omikuji onClose={() => setOmikuji(false)} />}
      {importing && <ImportDialog onClose={() => setImporting(false)} />}

      {list.length === 0 ? (
        <div className="card mt-10">
          <EmptyState
            title="Your shelf is empty"
            body="Search for a show you love and press + to start keeping track. Everything stays private in this browser."
            action={
              <Link to="/browse" className="btn btn-ink">
                Browse anime
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="no-scrollbar -mx-4 mt-10 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
            {tabs.map((t) => {
              const on = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => {
                    const p = new URLSearchParams(params);
                    if (t.key === "all") p.delete("status");
                    else p.set("status", t.key);
                    setParams(p, { replace: true });
                  }}
                  className={`relative shrink-0 px-3.5 pt-2 pb-3 text-sm transition ${on ? "text-sumi" : "text-mute hover:text-sumi-2"}`}
                >
                  {t.jp && <span className="mr-1.5 font-serif text-xs opacity-70">{t.jp}</span>}
                  {t.label}
                  <span className="ml-1.5 text-xs text-mute tabular-nums">{counts[t.key]}</span>
                  <span
                    className={`absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-shu transition duration-300 ${on ? "scale-x-100" : "scale-x-0"}`}
                  />
                </button>
              );
            })}
          </div>

          <CollectionsBar active={collectionId} onSelect={selectCollection} />

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <div className="relative min-w-48 flex-1 sm:max-w-xs">
              <IconSearch
                size={16}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mute"
              />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter your shelf"
                className="field h-10 py-0 pl-10"
              />
            </div>
            <select
              className="select"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort"
            >
              {Object.entries(SORTS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <div className="ml-auto flex rounded-full border border-line bg-kinu p-0.5">
              {VIEWS.map((v) => (
                <button
                  key={v}
                  onClick={() => changeView(v)}
                  aria-label={`${v} view`}
                  aria-pressed={view === v}
                  className={`grid h-8 w-9 place-items-center rounded-full transition ${view === v ? "bg-sumi text-washi" : "text-mute hover:text-sumi"}`}
                >
                  {v === "grid" ? (
                    <IconGrid size={16} />
                  ) : v === "list" ? (
                    <IconList size={16} />
                  ) : (
                    <span className="font-serif text-sm">系</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8">
            {shown.length === 0 ? (
              <EmptyState
                glyph="空"
                title="Nothing here yet"
                body={filter ? "No titles match that filter." : "Titles you move here will appear on this shelf."}
              />
            ) : view === "franchise" ? (
              <FranchiseShelf entries={shown} />
            ) : view === "grid" ? (
              <CardGrid>
                {shown.map((e, i) => (
                  <ShelfCard key={e.id} entry={e} index={i} />
                ))}
              </CardGrid>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {shown.map((e, i) => (
                  <EntryRow key={e.id} entry={e} index={i} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
