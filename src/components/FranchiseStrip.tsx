import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useLibrary } from "../context/library";
import { useFranchise } from "../hooks/useFranchise";
import { franchiseName, franchiseProgress, isCore, memberTitle, reattachMember, watchOrder } from "../lib/franchise";
import { STATUS_META } from "../lib/status";
import { kanjiNumber } from "../lib/format";
import ProgressRing from "./ProgressRing";
import { IconArrowRight } from "./Icons";

/**
 * 系譜 The franchise timeline on an anime page: every season and movie in watch order, your status on each,
 * overall progress and where to pick up. Links to the full franchise page.
 */
export default function FranchiseStrip({ animeId }: { animeId: number }) {
  const { franchise, detached, loading, error, retry } = useFranchise(animeId);
  const { map } = useLibrary();

  const view = useMemo(() => {
    if (!franchise) return null;
    const order = watchOrder(franchise);
    const core = order.filter(isCore);
    // Show the story entries; if this anime is an extra, include it so "you are here" is visible.
    const strip = core.some((m) => m.id === animeId) ? core : order.filter((m) => isCore(m) || m.id === animeId);
    return { order, strip, progress: franchiseProgress(franchise, map) };
  }, [franchise, map, animeId]);

  if (loading) {
    return (
      <section aria-busy className="space-y-3">
        <div className="skeleton h-5 w-48 rounded" />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="skeleton h-40 w-28 shrink-0 rounded-lg" />
          ))}
        </div>
      </section>
    );
  }
  if (error) {
    return (
      <p className="text-sm text-mute">
        Couldn't load related seasons.{" "}
        <button onClick={retry} className="text-shu hover:underline">
          Try again
        </button>
      </p>
    );
  }
  if (!franchise || !view) return null;
  if (detached) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-mute">
        You detached this from <span className="text-sumi-2">{franchiseName(franchise)}</span>.{" "}
        <button onClick={() => reattachMember(franchise.id, animeId)} className="text-shu hover:underline">
          Put it back
        </button>
      </p>
    );
  }
  if (view.order.length <= 1) return null;

  const { progress } = view;
  const name = franchiseName(franchise);

  return (
    <section className="reveal">
      <div className="mb-5 flex flex-wrap items-center gap-4 border-b border-line pb-4">
        <ProgressRing value={progress.ratio} size={58} />
        <div className="min-w-0 flex-1">
          <p className="font-serif text-xs text-shu">系譜 · Franchise</p>
          <h2 className="line-clamp-1 font-serif text-2xl tracking-tight">{name}</h2>
          <p className="mt-0.5 text-xs text-mute">
            {progress.coreDone}/{progress.core} story entries · {progress.episodesWatched}/{progress.episodes || "?"}{" "}
            episodes
            {view.order.length > progress.core && ` · ${view.order.length - progress.core} extras`}
          </p>
        </div>
        <Link to={`/franchise/${franchise.id}`} viewTransition className="btn btn-line shrink-0">
          All {view.order.length} <IconArrowRight size={15} />
        </Link>
      </div>

      {progress.next && progress.next.member.id !== animeId && (
        <Link
          to={`/anime/${progress.next.member.id}`}
          viewTransition
          className="group mb-5 flex items-center gap-3 rounded-2xl bg-shu-soft/60 p-3 transition hover:bg-shu-soft"
        >
          <img src={progress.next.member.image} alt="" className="h-14 w-10 rounded object-cover" loading="lazy" />
          <div className="min-w-0 flex-1">
            <p className="text-[0.68rem] font-medium tracking-wider text-shu uppercase">{progress.next.label}</p>
            <p className="line-clamp-1 text-sm font-medium">{memberTitle(progress.next.member, franchise.members)}</p>
          </div>
          <IconArrowRight size={16} className="text-shu transition group-hover:translate-x-1" />
        </Link>
      )}

      <ol className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {view.strip.map((m, i) => {
          const entry = map.get(m.id);
          const here = m.id === animeId;
          const meta = entry ? STATUS_META[entry.status] : null;
          return (
            <li
              key={m.id}
              className="w-28 shrink-0 animate-fade-up snap-start"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <Link
                to={`/anime/${m.id}`}
                viewTransition
                className="group block"
                aria-current={here ? "page" : undefined}
              >
                <div
                  style={{ backgroundColor: m.color ?? undefined }}
                  className={`relative aspect-[2/3] overflow-hidden rounded-lg transition duration-300 active:scale-95 ${
                    here
                      ? "ring-2 ring-shu ring-offset-2 ring-offset-washi"
                      : "ring-1 ring-line group-hover:-translate-y-1"
                  }`}
                >
                  <img src={m.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                  <span className="absolute top-1.5 left-1.5 rounded bg-ink/70 px-1.5 font-serif text-[0.65rem] text-snow backdrop-blur">
                    {kanjiNumber(i + 1)}
                  </span>
                  {meta && (
                    <span
                      className={`absolute right-1.5 bottom-1.5 rounded-full px-1.5 py-0.5 font-serif text-[0.6rem] ${meta.bg} ${meta.text}`}
                    >
                      {entry!.status === "watching" ? `${entry!.progress}/${entry!.episodes ?? "?"}` : meta.jp}
                    </span>
                  )}
                </div>
                <p
                  className={`mt-2 line-clamp-2 text-xs leading-snug ${here ? "font-medium text-shu" : "text-sumi-2"}`}
                >
                  {memberTitle(m, franchise.members)}
                </p>
                <p className="text-[0.65rem] text-mute">{[m.type, m.year].filter(Boolean).join(" · ")}</p>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
