import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { useLibrary } from "../context/library";
import { exportableSrc, saveNodeAsImage } from "../lib/saveFile";
import { useToast } from "../context/toast";
import { number } from "../lib/format";
import { Enso, Hanko } from "../components/Brand";
import { EmptyState } from "../components/States";
import { IconDownload } from "../components/Icons";
import { useCountUp } from "../hooks/useCountUp";

const MONTHS_JP = ["睦月", "如月", "弥生", "卯月", "皐月", "水無月", "文月", "葉月", "長月", "神無月", "霜月", "師走"];

function Big({ value, label, jp }: { value: number; label: string; jp: string }) {
  const n = useCountUp(value, 1400);
  return (
    <div>
      <p className="font-serif text-xs text-shu">{jp}</p>
      <p className="mt-1 font-serif text-4xl tabular-nums">{number(Math.round(n))}</p>
      <p className="text-xs text-mute">{label}</p>
    </div>
  );
}

/** 年鑑 A year of watching as a keepsake card you can save as an image. */
export default function Review() {
  const [params, setParams] = useSearchParams();
  const year = Number(params.get("year")) || new Date().getFullYear();
  const { list } = useLibrary();
  const watches = useLiveQuery(() => db.watches.toArray(), []);
  const stamps = useLiveQuery(() => db.stamps.toArray(), []);
  const card = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const years = useMemo(() => {
    const ys = new Set<number>([new Date().getFullYear()]);
    for (const w of watches ?? []) ys.add(new Date(w.at).getFullYear());
    for (const e of list) if (e.completedAt) ys.add(new Date(e.completedAt).getFullYear());
    return [...ys].sort((a, b) => b - a);
  }, [watches, list]);

  const r = useMemo(() => {
    const inYear = (ts: number | null | undefined) => ts != null && new Date(ts).getFullYear() === year;
    const byId = new Map(list.map((e) => [e.id, e]));
    const yw = (watches ?? []).filter((w) => inYear(w.at));
    const completed = list.filter((e) => inYear(e.completedAt));
    const minutes = yw.reduce((n, w) => n + (byId.get(w.animeId)?.durationMin ?? 24), 0);
    const months = Array.from({ length: 12 }, () => 0);
    for (const w of yw) months[new Date(w.at).getMonth()]++;
    const touched = new Set([...yw.map((w) => w.animeId), ...completed.map((e) => e.id)]);
    const genres = new Map<string, number>();
    for (const id of touched) for (const g of byId.get(id)?.genres ?? []) genres.set(g, (genres.get(g) ?? 0) + 1);
    const best = [...completed].sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0];
    return {
      episodes: yw.length,
      hours: Math.round(minutes / 60),
      completed: completed.length,
      shows: touched.size,
      months,
      busiest: months.some(Boolean) ? months.indexOf(Math.max(...months)) : null,
      genres: [...genres.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3),
      best,
      seals: (stamps ?? []).filter((s) => inYear(s.at)).length,
    };
  }, [list, watches, stamps, year]);

  async function save() {
    if (!card.current) return;
    setSaving(true);
    try {
      await saveNodeAsImage(card.current, `kiroku-${year}-review.png`);
    } catch {
      toast("Couldn't create the image. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const maxMonth = Math.max(1, ...r.months);
  const empty = !r.shows && !r.completed;

  return (
    <div className="shell py-12">
      <header className="flex animate-fade-up flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">年鑑 · Year in review</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Your {year} in anime</h1>
        </div>
        <div className="flex gap-2">
          <select
            className="select"
            value={year}
            onChange={(e) => setParams({ year: e.target.value })}
            aria-label="Year"
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <button onClick={save} disabled={saving || empty} className="btn btn-ink">
            <IconDownload size={15} /> {saving ? "Painting…" : "Save image"}
          </button>
        </div>
      </header>

      {empty ? (
        <div className="card mt-10">
          <EmptyState
            title={`Nothing logged in ${year} yet`}
            body="Episodes you log with the + button and shows you finish this year will fill this card."
            action={
              <Link to="/library" className="btn btn-ink">
                Open your shelf
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-10 flex justify-center">
          {/* The keepsake card (this node is what gets saved as an image) */}
          <div
            ref={card}
            className="relative w-full max-w-md animate-fade-up overflow-hidden rounded-3xl border border-line bg-kinu p-8 shadow-[0_40px_90px_-40px_rgb(34_32_28/0.5)]"
          >
            <div className="seigaiha pointer-events-none absolute inset-x-0 bottom-0 h-28 [mask-image:linear-gradient(to_top,black,transparent)] opacity-60" />
            <Enso size={180} loop={false} className="pointer-events-none absolute -top-10 -right-10 text-shu/15" />
            <div className="relative">
              <div className="flex items-center gap-3">
                <Hanko size={34} />
                <div>
                  <p className="font-serif text-sm">記録 · Kiroku</p>
                  <p className="text-[0.62rem] tracking-[0.3em] text-mute uppercase">年鑑 {year}</p>
                </div>
              </div>

              <p className="mt-8 font-serif text-5xl leading-none">{year}</p>
              <p className="mt-2 text-sm text-mute">a year of stories</p>

              <div className="mt-8 grid grid-cols-2 gap-6">
                <Big value={r.episodes} label="episodes" jp="話数" />
                <Big value={r.hours} label="hours watched" jp="時間" />
                <Big value={r.completed} label="shows finished" jp="完走" />
                <Big value={r.seals} label="seals earned" jp="御朱印" />
              </div>

              {r.best && (
                <div className="mt-8 flex items-center gap-4 rounded-2xl bg-paper/70 p-3">
                  <img
                    src={exportableSrc(r.best.image)}
                    alt=""
                    crossOrigin="anonymous"
                    className="h-24 w-16 rounded object-cover"
                  />
                  <div className="min-w-0">
                    <p className="font-serif text-xs text-shu">今年の一本 · Show of the year</p>
                    <p className="mt-1 line-clamp-2 font-serif text-lg leading-snug">
                      {r.best.title_english || r.best.title}
                    </p>
                    {r.best.score && <p className="mt-1 text-xs text-mute">You rated it {r.best.score}/10</p>}
                  </div>
                </div>
              )}

              {r.genres.length > 0 && (
                <div className="mt-6">
                  <p className="font-serif text-xs text-shu">好み · Your genres</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {r.genres.map(([g], i) => (
                      <span key={g} className="chip">
                        <span className="font-serif text-shu">{["一", "二", "三"][i]}</span> {g}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {r.busiest != null && (
                <div className="mt-6">
                  <p className="font-serif text-xs text-shu">
                    月 · Busiest month: {MONTHS_JP[r.busiest]} (
                    {new Date(year, r.busiest).toLocaleDateString(undefined, { month: "long" })})
                  </p>
                  <div className="mt-3 flex h-16 items-end gap-1 overflow-hidden">
                    {r.months.map((n, i) => (
                      <div
                        key={i}
                        className={`flex-1 origin-bottom animate-[rise_.9s_cubic-bezier(.22,1,.36,1)_both] rounded-t-sm ${i === r.busiest ? "bg-shu" : "bg-sumi/20"}`}
                        style={{ height: `${Math.max(4, (n / maxMonth) * 100)}%`, animationDelay: `${i * 50}ms` }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-8 text-center font-serif text-xs text-mute">
                一期一会 — every story, once in a lifetime
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
