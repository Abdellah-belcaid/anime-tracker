import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAniList } from "../hooks/useAniList";
import { GENRES_QUERY, SEARCH_QUERY, toAnimeList, type GenresData, type SearchData } from "../api/queries";
import { useDebounce } from "../hooks/useDebounce";
import AnimeCard, { CardGrid, CardSkeleton } from "../components/AnimeCard";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorState } from "../components/States";
import { IconSearch, IconX } from "../components/Icons";
import { number } from "../lib/format";
import { rememberSearch } from "../lib/recent";
import { useLibrary } from "../context/library";
import Switch from "../components/Switch";

const TYPES = [
  ["", "All types"],
  ["tv", "TV"],
  ["movie", "Movie"],
  ["ova", "OVA"],
  ["ona", "ONA"],
  ["special", "Special"],
] as const;

const FORMAT_MAP: Record<string, string[]> = {
  tv: ["TV", "TV_SHORT"],
  movie: ["MOVIE"],
  ova: ["OVA"],
  ona: ["ONA"],
  special: ["SPECIAL"],
};
const STATUS_MAP: Record<string, string> = { airing: "RELEASING", complete: "FINISHED", upcoming: "NOT_YET_RELEASED" };
const SORT_MAP: Record<string, string> = {
  members: "POPULARITY_DESC",
  score: "SCORE_DESC",
  start_date: "START_DATE_DESC",
  title: "TITLE_ROMAJI",
  trending: "TRENDING_DESC",
};

const STATUS = [
  ["", "Any status"],
  ["airing", "Airing"],
  ["complete", "Finished"],
  ["upcoming", "Upcoming"],
] as const;

const SEASONS = [
  ["", "Any season"],
  ["WINTER", "Winter 冬"],
  ["SPRING", "Spring 春"],
  ["SUMMER", "Summer 夏"],
  ["FALL", "Autumn 秋"],
] as const;

/** Every year AniList has anime for, newest first (plus next year for announced shows). */
const YEARS = Array.from({ length: new Date().getFullYear() + 2 - 1960 }, (_, i) =>
  String(new Date().getFullYear() + 1 - i),
);

const ORDERS = [
  ["", "Best match"],
  ["members", "Most popular"],
  ["trending", "Trending"],
  ["score", "Highest rated"],
  ["start_date", "Newest"],
  ["title", "A → Z"],
] as const;

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const type = params.get("type") ?? "";
  const status = params.get("status") ?? "";
  const genre = params.get("genre") ?? "";
  const order = params.get("order") ?? "";
  const season = params.get("season") ?? "";
  const year = params.get("year") ?? "";
  const hideMine = params.get("hide") === "1";
  const { map } = useLibrary();
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [text, setText] = useState(q);
  const debounced = useDebounce(text, 450);

  useEffect(() => setText(q), [q]);

  function update(next: Record<string, string>, resetPage = true) {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    if (resetPage) p.delete("page");
    setParams(p, { replace: !("page" in next) });
  }

  useEffect(() => {
    if (debounced.trim() !== q) {
      update({ q: debounced.trim() });
      rememberSearch(debounced);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const vars = useMemo(
    () => ({
      page,
      search: q || null,
      format: FORMAT_MAP[type] ?? null,
      status: STATUS_MAP[status] ?? null,
      genre: genre || null,
      sort: [SORT_MAP[order] ?? (q ? "SEARCH_MATCH" : "POPULARITY_DESC"), "POPULARITY_DESC"],
      // AniList's season filter needs a year; picking a season alone means "this year".
      season: season || null,
      year: year ? Number(year) : season ? new Date().getFullYear() : null,
    }),
    [q, type, status, genre, order, page, season, year],
  );

  const res = useAniList<SearchData>(SEARCH_QUERY, vars);
  const genres = useAniList<GenresData>(GENRES_QUERY);
  const shown = (res.data ?? res.stale)?.Page;
  const items = useMemo(
    () => toAnimeList(shown?.media).filter((a) => !hideMine || !map.has(a.id)),
    [shown, hideMine, map],
  );
  const genreList = (genres.data?.GenreCollection ?? []).filter((g) => g !== "Hentai");

  const activeFilters = [type, status, genre, order, season, year].filter(Boolean).length;

  function goPage(p: number) {
    update({ page: String(p) }, false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="shell py-12">
      <header className="animate-fade-up">
        <p className="eyebrow">探す · Browse</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
          {q ? (
            <>
              Results for <span className="text-shu">“{q}”</span>
            </>
          ) : (
            "Find something to watch"
          )}
        </h1>
      </header>

      <div className="mt-8 space-y-4">
        <div className="relative">
          <IconSearch className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-mute" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search by title…"
            aria-label="Search by title"
            className="field h-14 pr-12 pl-13 text-base"
            autoFocus={!q}
          />
          {text && (
            <button
              onClick={() => setText("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-4 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-mute hover:bg-paper hover:text-sumi"
            >
              <IconX size={15} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select className="select" value={type} onChange={(e) => update({ type: e.target.value })} aria-label="Type">
            {TYPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={status}
            onChange={(e) => update({ status: e.target.value })}
            aria-label="Status"
          >
            {STATUS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={season}
            onChange={(e) => update({ season: e.target.value })}
            aria-label="Season"
          >
            {SEASONS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select className="select" value={year} onChange={(e) => update({ year: e.target.value })} aria-label="Year">
            <option value="">Any year</option>
            {YEARS.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select
            className="select"
            value={order}
            onChange={(e) => update({ order: e.target.value })}
            aria-label="Sort"
          >
            {ORDERS.map(([v, l]) => (
              <option key={v} value={v}>
                {v === "" && !q ? "Most popular" : l}
              </option>
            ))}
          </select>
          <Switch checked={hideMine} onChange={(on) => update({ hide: on ? "1" : "" }, false)} className="px-2 text-xs">
            Hide my shelf
          </Switch>
          {activeFilters > 0 && (
            <button
              onClick={() => update({ type: "", status: "", genre: "", order: "", season: "", year: "" })}
              className="btn btn-ghost text-xs"
            >
              Reset filters
            </button>
          )}
          <span className="ml-auto text-xs text-mute tabular-nums">
            {shown?.pageInfo?.total
              ? `${number(shown.pageInfo.total)}${shown.pageInfo.total >= 5000 ? "+" : ""} titles`
              : ""}
          </span>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {genreList.map((g) => {
            const on = g === genre;
            return (
              <button
                key={g}
                onClick={() => update({ genre: on ? "" : g })}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${
                  on ? "border-sumi bg-sumi text-washi" : "border-line bg-kinu text-sumi-2 hover:border-sumi-2/30"
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`mt-10 transition-opacity duration-300 ${res.loading && shown ? "opacity-50" : ""}`}>
        {res.error ? (
          <ErrorState message={res.error} onRetry={res.retry} />
        ) : !shown ? (
          <CardGrid>
            {Array.from({ length: 18 }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </CardGrid>
        ) : items.length === 0 ? (
          <EmptyState
            glyph="無"
            title="Nothing found"
            body="Try a different spelling, the Japanese title, or loosen the filters."
          />
        ) : (
          <>
            <CardGrid>
              {items.map((a, i) => (
                <AnimeCard key={a.id} anime={a} index={i} />
              ))}
            </CardGrid>
            <Pagination page={page} last={shown.pageInfo?.lastPage ?? 1} onChange={goPage} />
          </>
        )}
      </div>
    </div>
  );
}
