import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { clearAll, exportBackup, importBackup } from "../db/library";
import { useLibrary } from "../context/library";
import { useToast } from "../context/toast";
import { STATUSES, STATUS_META } from "../lib/status";
import { number, timeAgo } from "../lib/format";
import { saveTextFile } from "../lib/saveFile";
import { EmptyState, SectionHeader } from "../components/States";
import { useCountUp } from "../hooks/useCountUp";
import InkHeatmap from "../components/InkHeatmap";
import { episodesByDay, streaks } from "../lib/stats";
import { IconDownload, IconTrash, IconUpload } from "../components/Icons";

function Tile({
  jp,
  label,
  value,
  format = (n) => number(Math.round(n)),
  sub,
  index = 0,
}: {
  jp: string;
  label: string;
  value: number | null;
  format?: (n: number) => string;
  sub?: string;
  index?: number;
}) {
  const shown = useCountUp(value ?? 0);
  return (
    <div className="card animate-fade-up p-5" style={{ animationDelay: `${index * 70}ms` }}>
      <p className="flex items-baseline gap-2 text-xs text-mute">
        <span className="font-serif text-shu">{jp}</span> {label}
      </p>
      <p className="mt-3 font-serif text-4xl tracking-tight tabular-nums">{value == null ? "—" : format(shown)}</p>
      {sub && <p className="mt-1 text-xs text-mute">{sub}</p>}
    </div>
  );
}

export default function Journal() {
  const { list } = useLibrary();
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const activity = useLiveQuery(() => db.activity.orderBy("at").reverse().limit(25).toArray(), []);
  const watches = useLiveQuery(() => db.watches.toArray(), []);
  const stampCount = useLiveQuery(() => db.stamps.count(), []) ?? 0;
  const watchDays = useMemo(() => episodesByDay(watches ?? []), [watches]);
  const streak = useMemo(() => streaks(watchDays), [watchDays]);

  const stats = useMemo(() => {
    const episodes = list.reduce((n, e) => n + e.progress, 0);
    const minutes = list.reduce((n, e) => n + e.progress * (e.durationMin ?? 24), 0);
    const scored = list.filter((e) => e.score != null);
    const mean = scored.length ? scored.reduce((n, e) => n + e.score!, 0) / scored.length : null;
    const byStatus = STATUSES.map((s) => ({ s, n: list.filter((e) => e.status === s).length }));
    const genreCount = new Map<string, number>();
    for (const e of list) for (const g of e.genres) genreCount.set(g, (genreCount.get(g) ?? 0) + 1);
    const genres = [...genreCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const scores = Array.from({ length: 10 }, (_, i) => scored.filter((e) => e.score === i + 1).length);
    return { episodes, minutes, mean, byStatus, genres, scores, scoredCount: scored.length };
  }, [list]);

  async function doExport() {
    try {
      const how = await saveTextFile(
        `kiroku-backup-${new Date().toISOString().slice(0, 10)}.json`,
        await exportBackup(),
      );
      toast(how === "shared" ? "Backup ready" : "Backup downloaded");
    } catch {
      toast("Backup cancelled");
    }
  }

  async function doImport(file: File) {
    setBusy(true);
    try {
      const n = await importBackup(await file.text());
      toast(`Imported ${n} titles`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function doClear() {
    if (
      !confirm("Erase your whole library and journal from this browser? Export a backup first if you want to keep it.")
    )
      return;
    await clearAll();
    toast("Library cleared");
  }

  const days = stats.minutes / 1440;
  const maxGenre = stats.genres[0]?.[1] ?? 1;
  const maxScore = Math.max(1, ...stats.scores);

  return (
    <div className="shell py-12">
      <header className="animate-fade-up">
        <p className="eyebrow">日誌 · Journal</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Your viewing journal</h1>
        <p className="mt-2 text-sm text-mute">A quiet record of everything you have watched.</p>
      </header>

      {list.length === 0 ? (
        <div className="card mt-10">
          <EmptyState
            title="Nothing recorded yet"
            body="Once you add anime and log episodes, your journal fills itself in."
            action={
              <Link to="/browse" className="btn btn-ink">
                Find something to watch
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-10 space-y-16">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile jp="作品" label="Titles" value={list.length} sub={`${stats.byStatus[2].n} completed`} />
            <Tile jp="話数" label="Episodes watched" value={stats.episodes} index={1} />
            <Tile
              jp="時間"
              label="Time spent"
              value={days >= 1 ? days : stats.minutes / 60}
              format={(n) => (days >= 1 ? `${n.toFixed(1)}d` : `${Math.round(n)}h`)}
              sub={`≈ ${number(Math.round(stats.minutes / 60))} hours`}
              index={2}
            />
            <Tile
              jp="評価"
              label="Mean score"
              value={stats.mean}
              format={(n) => n.toFixed(2)}
              sub={`${stats.scoredCount} rated`}
              index={3}
            />
          </div>

          <section className="reveal">
            <SectionHeader
              jp="墨"
              title="Ink calendar"
              aside={
                <p className="flex items-center gap-3 text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`font-serif text-lg ${streak.current ? "animate-pulse text-shu" : "text-mute"}`}>
                      炎
                    </span>
                    <span className="tabular-nums">{streak.current}</span>
                    <span className="text-mute">day streak</span>
                  </span>
                  <span className="text-mute">· best {streak.best}</span>
                </p>
              }
            />
            {watchDays.size ? (
              <InkHeatmap days={watchDays} />
            ) : (
              <p className="text-sm text-mute">Log episodes with the + button and each day fills with ink.</p>
            )}
          </section>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { to: "/stamps", jp: "御朱印", title: "Seal book", body: `${stampCount} seals collected` },
              { to: "/tiers", jp: "番付", title: "Tier list", body: "Rank your shelf from S to D" },
              {
                to: `/review?year=${new Date().getFullYear()}`,
                jp: "年鑑",
                title: `${new Date().getFullYear()} in review`,
                body: "Your year as a keepsake card",
              },
            ].map((c, i) => (
              <Link
                key={c.to}
                to={c.to}
                viewTransition
                className="group card relative animate-fade-up overflow-hidden p-5 transition hover:-translate-y-0.5 hover:border-sumi-2/30"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <span className="pointer-events-none absolute -right-2 -bottom-6 font-serif text-7xl text-sumi/[0.05] transition duration-500 group-hover:text-shu/10">
                  {c.jp}
                </span>
                <p className="font-serif text-xs text-shu">{c.jp}</p>
                <p className="mt-2 font-serif text-xl">{c.title}</p>
                <p className="mt-1 text-xs text-mute">{c.body}</p>
              </Link>
            ))}
          </div>

          <section className="reveal">
            <SectionHeader jp="状態" title="By status" />
            <div className="flex h-3 overflow-hidden rounded-full bg-paper">
              {stats.byStatus
                .filter((x) => x.n)
                .map(({ s, n }) => (
                  <div
                    key={s}
                    className="h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full"
                    style={{ width: `${(n / list.length) * 100}%`, background: STATUS_META[s].color }}
                    title={`${STATUS_META[s].label}: ${n}`}
                  />
                ))}
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
              {stats.byStatus.map(({ s, n }) => (
                <li key={s}>
                  <Link to={`/library?status=${s}`} className="group flex items-center gap-2 text-sm">
                    <span className={`h-2.5 w-2.5 rounded-full ${STATUS_META[s].dot}`} />
                    <span className="text-sumi-2 group-hover:text-sumi">{STATUS_META[s].label}</span>
                    <span className="text-mute tabular-nums">{n}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-16 lg:grid-cols-2">
            <section className="reveal">
              <SectionHeader jp="ジャンル" title="Favourite genres" />
              {stats.genres.length === 0 ? (
                <p className="text-sm text-mute">No genres yet.</p>
              ) : (
                <ul className="space-y-3">
                  {stats.genres.map(([g, n]) => (
                    <li key={g} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3 text-sm">
                      <span className="truncate text-sumi-2">{g}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-paper">
                        <span
                          className="block h-full rounded-full bg-ai/80 transition-all duration-700"
                          style={{ width: `${(n / maxGenre) * 100}%` }}
                        />
                      </span>
                      <span className="text-right text-mute tabular-nums">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="reveal">
              <SectionHeader jp="点数" title="Your scores" />
              {stats.scoredCount === 0 ? (
                <p className="text-sm text-mute">Rate a few titles to see your distribution.</p>
              ) : (
                <div className="flex h-40 items-end gap-2">
                  {stats.scores.map((n, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-2">
                      <span className="text-[0.65rem] text-mute tabular-nums">{n || ""}</span>
                      <div
                        className={`w-full rounded-t-sm transition-all duration-700 ${n ? "bg-shu/80" : "bg-paper"}`}
                        style={{ height: `${Math.max(4, (n / maxScore) * 100)}px` }}
                        title={`${n} rated ${i + 1}`}
                      />
                      <span className="text-xs text-sumi-2 tabular-nums">{i + 1}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="reveal">
            <SectionHeader jp="履歴" title="Recent activity" />
            {!activity?.length ? (
              <p className="text-sm text-mute">No activity yet.</p>
            ) : (
              <ol className="relative ml-2 border-l border-line">
                {activity.map((a) => (
                  <li key={a.id} className="relative flex items-center gap-4 py-2.5 pl-6">
                    <span
                      className={`absolute -left-[5px] h-2.5 w-2.5 rounded-full border-2 border-washi ${a.kind === "removed" ? "bg-mute" : a.kind === "added" ? "bg-shu" : "bg-ai"}`}
                    />
                    <img
                      src={a.image}
                      alt=""
                      loading="lazy"
                      className="h-10 w-7 shrink-0 rounded-sm object-cover ring-1 ring-line"
                    />
                    <div className="min-w-0 flex-1 text-sm">
                      <Link to={`/anime/${a.animeId}`} className="line-clamp-1 font-medium hover:text-shu">
                        {a.title}
                      </Link>
                      <p className="text-xs text-mute">{a.detail}</p>
                    </div>
                    <time className="shrink-0 text-xs text-mute">{timeAgo(a.at)}</time>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}

      <section className="reveal mt-16">
        <SectionHeader jp="保存" title="Your data" />
        <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm leading-relaxed text-sumi-2">
            Everything is stored locally in your browser (IndexedDB) — no account needed. Export a backup to move it to
            another device or keep it safe.
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={doExport} disabled={!list.length} className="btn btn-line">
              <IconDownload size={16} /> Export
            </button>
            <button onClick={() => fileInput.current?.click()} disabled={busy} className="btn btn-line">
              <IconUpload size={16} /> Import
            </button>
            <button
              onClick={doClear}
              disabled={!list.length}
              className="btn btn-ghost text-shu hover:bg-shu-soft hover:text-shu"
            >
              <IconTrash size={16} /> Clear
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
