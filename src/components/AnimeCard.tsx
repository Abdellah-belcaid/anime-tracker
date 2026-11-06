import type { ReactNode } from "react";
import { Link, useViewTransitionState } from "react-router-dom";
import { useEntry } from "../context/library";
import { STATUS_META } from "../lib/status";
import { displayTitle, metaLine } from "../lib/format";
import type { Anime, DetailPreviewState } from "../types/anime";
import QuickAdd from "./StatusMenu";
import { IconStar } from "./Icons";
import { useTilt } from "../hooks/useTilt";
import { NewBadge } from "./LibraryControls";
import PosterImage from "./PosterImage";
import { tap } from "../lib/haptics";

export default function AnimeCard({ anime, index = 0, footer }: { anime: Anime; index?: number; footer?: ReactNode }) {
  const entry = useEntry(anime.id);
  const title = displayTitle(anime);
  const href = `/anime/${anime.id}`;
  const tilt = useTilt();
  // Name the poster only while navigating, so it morphs into the detail page poster.
  const morphing = useViewTransitionState(href);

  return (
    <article className="group animate-fade-up" style={{ animationDelay: `${Math.min(index, 18) * 35}ms` }}>
      <Link
        to={href}
        viewTransition
        state={{ preview: anime } satisfies DetailPreviewState}
        {...tilt}
        style={{ backgroundColor: anime.color ?? undefined, viewTransitionName: morphing ? "poster" : undefined }}
        onClick={() => tap()}
        className="tilt gleam relative block aspect-[2/3] overflow-hidden rounded-md bg-paper ring-1 ring-line/70 transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_22px_40px_-22px_rgb(34_32_28/0.55)] active:scale-[0.97] active:duration-150"
      >
        <PosterImage
          small={anime.imageMd}
          large={anime.image}
          className="h-full w-full object-cover duration-[900ms] group-hover:scale-[1.045]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/0 to-transparent opacity-0 transition duration-500 group-hover:opacity-100" />
        {anime.synopsis && (
          <p className="pointer-events-none absolute inset-x-0 bottom-0 line-clamp-4 translate-y-3 p-3 text-[0.72rem] leading-relaxed text-snow/95 opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            {anime.synopsis}
          </p>
        )}
        {anime.score != null && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-kinu/90 px-2 py-0.5 text-[0.7rem] font-medium text-sumi backdrop-blur">
            <IconStar size={11} filled className="text-kincha" />
            {anime.score.toFixed(1)}
          </span>
        )}
        {entry && <NewBadge entry={entry} className="absolute bottom-2 left-2" />}
        {entry && (
          <span
            className={`absolute top-2 right-2 rounded-full px-2 py-0.5 font-serif text-[0.68rem] ${STATUS_META[entry.status].bg} ${STATUS_META[entry.status].text}`}
          >
            {STATUS_META[entry.status].jp}
          </span>
        )}
      </Link>

      <div className="mt-3 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Link to={href} viewTransition state={{ preview: anime } satisfies DetailPreviewState}>
            <h3 className="line-clamp-2 text-[0.9rem] leading-snug font-medium transition group-hover:text-shu">
              {title}
            </h3>
          </Link>
          <p className="mt-1 truncate text-xs text-mute">{metaLine(anime) || " "}</p>
          {footer}
        </div>
        <QuickAdd anime={anime} />
      </div>
    </article>
  );
}

export function CardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[2/3] rounded-md" />
      <div className="skeleton mt-3 h-3.5 w-4/5 rounded" />
      <div className="skeleton mt-2 h-3 w-1/2 rounded" />
    </div>
  );
}

export function CardGrid({ children, dense = false }: { children: ReactNode; dense?: boolean }) {
  return (
    <div
      className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 ${
        dense ? "lg:grid-cols-6" : "lg:grid-cols-5 xl:grid-cols-6"
      }`}
    >
      {children}
    </div>
  );
}

/**
 * Swipeable rail on phones, regular grid from `sm` up. One DOM, so images load once.
 * Children are wrapped so each card gets a rail-friendly width on small screens.
 */
export function RailGrid({ children }: { children: ReactNode[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-4 lg:grid-cols-6">
      {children.map((child, i) => (
        <div key={i} className="w-[40vw] max-w-44 min-w-32 shrink-0 snap-start sm:w-auto sm:max-w-none sm:min-w-0">
          {child}
        </div>
      ))}
    </div>
  );
}
