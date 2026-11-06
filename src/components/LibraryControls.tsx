import { Link } from "react-router-dom";
import type { LibraryEntry } from "../db/db";
import { stepProgress } from "../db/library";
import { useToast } from "../context/toast";
import { STATUS_META } from "../lib/status";
import { IconMinus, IconPlus } from "./Icons";
import { unwatchedCount } from "../lib/stats";
import { tap } from "../lib/haptics";

/** "新 +2" badge for aired episodes the user hasn't watched yet. Renders nothing when caught up. */
export function NewBadge({ entry, className = "" }: { entry: LibraryEntry; className?: string }) {
  const n = unwatchedCount(entry);
  if (!n) return null;
  return (
    <span
      title={`${n} new episode${n > 1 ? "s" : ""} aired`}
      className={`inline-flex items-center gap-1 rounded-full bg-shu px-2 py-0.5 text-[0.68rem] font-medium text-snow shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-shu)_25%,transparent)] ${className}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inset-0 animate-ping rounded-full bg-snow/80" />
        <span className="relative h-1.5 w-1.5 rounded-full bg-snow" />
      </span>
      <span className="font-serif">新</span> +{n}
    </span>
  );
}

export function ProgressBar({ value, max, className = "" }: { value: number; max: number | null; className?: string }) {
  const pct = max ? Math.min(100, (value / max) * 100) : value > 0 ? 100 : 0;
  return (
    <div className={`h-1 overflow-hidden rounded-full bg-paper ${className}`}>
      <div
        className={`h-full rounded-full transition-[width] duration-700 ease-out ${max ? "bg-shu" : "bg-shu/40"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function ProgressStepper({ entry, size = "md" }: { entry: LibraryEntry; size?: "sm" | "md" }) {
  const toast = useToast();
  const sm = size === "sm";
  const maxed = entry.episodes != null && entry.progress >= entry.episodes;

  async function step(delta: number) {
    tap(delta > 0 ? 10 : 6);
    const status = await stepProgress(entry.id, delta);
    if (status === "completed") toast("Finished — marked as Completed ✦");
  }

  return (
    <div className={`inline-flex items-center rounded-full border border-line bg-kinu ${sm ? "h-8" : "h-10"}`}>
      <button
        onClick={() => step(-1)}
        disabled={entry.progress <= 0}
        aria-label="Previous episode"
        className={`grid h-full place-items-center rounded-l-full text-sumi-2 transition hover:bg-paper disabled:opacity-30 ${sm ? "w-8" : "w-10"}`}
      >
        <IconMinus size={sm ? 14 : 16} />
      </button>
      <span className={`min-w-14 text-center tabular-nums ${sm ? "text-xs" : "text-sm"}`}>
        <span className="font-medium text-sumi">{entry.progress}</span>
        <span className="text-mute"> / {entry.episodes ?? "?"}</span>
      </span>
      <button
        onClick={() => step(1)}
        disabled={maxed}
        aria-label="Next episode"
        className={`grid h-full place-items-center rounded-r-full text-sumi-2 transition hover:bg-sumi hover:text-washi disabled:opacity-30 ${sm ? "w-8" : "w-10"}`}
      >
        <IconPlus size={sm ? 14 : 16} />
      </button>
    </div>
  );
}

/** Horizontal card for "continue watching" rows and list view. */
export function EntryRow({ entry, index = 0 }: { entry: LibraryEntry; index?: number }) {
  const meta = STATUS_META[entry.status];
  const title = entry.title_english || entry.title;
  return (
    <div
      className="group flex animate-fade-up items-center gap-4 rounded-2xl border border-line/80 bg-kinu/80 p-3 transition hover:border-sumi-2/20 hover:bg-kinu"
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
    >
      <Link to={`/anime/${entry.id}`} className="shrink-0 overflow-hidden rounded-md ring-1 ring-line/70">
        <img
          src={entry.image}
          alt=""
          loading="lazy"
          className="h-[84px] w-[60px] object-cover transition duration-700 group-hover:scale-105"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <Link to={`/anime/${entry.id}`} className="line-clamp-1 text-sm font-medium transition hover:text-shu">
          {title}
        </Link>
        <div className="mt-1 flex items-center gap-2 text-xs text-mute">
          <span className={`inline-flex items-center gap-1.5 ${meta.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
            {meta.short}
          </span>
          {entry.type && <span>· {entry.type}</span>}
          {entry.score != null && <span>· ★ {entry.score}</span>}
          <NewBadge entry={entry} className="ml-1" />
        </div>
        <ProgressBar value={entry.progress} max={entry.episodes} className="mt-3 max-w-56" />
      </div>
      <ProgressStepper entry={entry} size="sm" />
    </div>
  );
}
