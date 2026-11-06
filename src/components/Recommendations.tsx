import { useMemo, type ReactNode } from "react";
import { useLibrary } from "../context/library";
import { useToast } from "../context/toast";
import { useAniList } from "../hooks/useAniList";
import { useTaste } from "../hooks/useTaste";
import { useFranchise } from "../hooks/useFranchise";
import {
  DISCOVER_QUERY,
  FOR_YOU_QUERY,
  toAnimeList,
  type ForYouData,
  type MediaPage,
  type RawMedia,
} from "../api/queries";
import { dismissRecommendation, undismissRecommendation } from "../db/library";
import { displayTitle } from "../lib/format";
import { matchingGenres, rankScore, topGenres, topTags, type Taste } from "../lib/taste";
import type { Anime, AnimeDetail } from "../types/anime";
import AnimeCard, { CardSkeleton } from "./AnimeCard";
import { SectionHeader } from "./States";
import { IconX } from "./Icons";

/** Horizontal, snap-scrolling row of cards. The native-app pattern for discovery on phones. */
export function Rail({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:px-0 ${className}`}
    >
      {children}
    </div>
  );
}

export const RailItem = ({ children }: { children: ReactNode }) => (
  <div className="w-[38vw] max-w-44 min-w-32 shrink-0 snap-start sm:w-44">{children}</div>
);

interface Candidate {
  anime: Anime;
  reason: string;
  boost: number;
}

/** A recommendation card: why it's here, and a way to say "not for me" (which teaches the profile). */
function RecCard({ c, index }: { c: Candidate; index: number }) {
  const toast = useToast();
  return (
    <AnimeCard
      anime={c.anime}
      index={index}
      footer={
        <div className="mt-1.5 flex items-start justify-between gap-1">
          <p className="line-clamp-2 text-[0.68rem] leading-snug text-shu/90">{c.reason}</p>
          <button
            onClick={async () => {
              await dismissRecommendation(c.anime);
              toast(`Got it, fewer like ${displayTitle(c.anime)}`, {
                label: "Undo",
                run: () => undismissRecommendation(c.anime.id),
              });
            }}
            aria-label={`Not interested in ${displayTitle(c.anime)}`}
            title="Not interested"
            className="-mt-0.5 -mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-full text-mute transition hover:bg-paper hover:text-shu"
          >
            <IconX size={12} />
          </button>
        </div>
      }
    />
  );
}

function rank(candidates: Map<number, Candidate>, taste: Taste, exclude: Set<number>, n: number) {
  return [...candidates.values()]
    .filter((c) => !exclude.has(c.anime.id))
    .sort((a, b) => rankScore(b.anime, taste, b.boost) - rankScore(a.anime, taste, a.boost))
    .slice(0, n);
}

function tasteReason(a: Anime, taste: Taste) {
  const g = matchingGenres(a, taste);
  return g.length ? `Your kind of ${g.join(" + ").toLowerCase()}` : "Highly rated in genres you watch";
}

function RailSkeleton() {
  return (
    <Rail>
      {Array.from({ length: 6 }, (_, i) => (
        <RailItem key={i}>
          <CardSkeleton />
        </RailItem>
      ))}
    </Rail>
  );
}

/**
 * おすすめ Home "For you": AniList fan recommendations from your best-loved shows, plus top-rated anime in the
 * genres and themes you favour. Everything is ranked by your taste profile, with a reason on every card.
 */
export function ForYou() {
  const { list, map } = useLibrary();
  const { taste, exclude, ready } = useTaste();

  const seeds = useMemo(
    () =>
      [...list]
        .filter((e) => (e.score ?? 0) >= 7 || e.favorite || e.status === "completed")
        .sort((a, b) => (b.score ?? 0) + (b.favorite ? 2 : 0) - ((a.score ?? 0) + (a.favorite ? 2 : 0)))
        .slice(0, 6)
        .map((e) => e.id)
        .sort((a, b) => a - b), // stable cache key
    [list],
  );
  const genres = useMemo(() => topGenres(taste, 3), [taste]);
  const tags = useMemo(() => topTags(taste, 2), [taste]);

  const fans = useAniList<ForYouData>(seeds.length ? FOR_YOU_QUERY : null, { ids: seeds });
  const discover = useAniList<{ Page: MediaPage }>(genres.length ? DISCOVER_QUERY : null, {
    genres,
    tags: tags.length ? tags : null,
    page: 1,
  });

  const picks = useMemo(() => {
    if ((seeds.length && !fans.data) || (genres.length && !discover.data && !discover.error) || !ready)
      return undefined;
    const pool = new Map<number, Candidate>();
    for (const m of fans.data?.Page.media ?? []) {
      const seed = map.get(m.id);
      for (const n of m.recommendations.nodes) {
        const r = n.mediaRecommendation;
        if (!r || r.isAdult) continue;
        const prev = pool.get(r.id);
        const boost = (prev?.boost ?? 0) + Math.min(1, Math.max(0, n.rating) / 150) + (prev ? 0.35 : 0);
        pool.set(r.id, {
          anime: toAnimeList([r as RawMedia])[0],
          reason: prev?.reason ?? `Because you liked ${seed ? displayTitle(seed) : "a favourite"}`,
          boost,
        });
      }
    }
    for (const a of toAnimeList(discover.data?.Page.media)) {
      if (!pool.has(a.id)) pool.set(a.id, { anime: a, reason: tasteReason(a, taste), boost: 0.1 });
    }
    return rank(pool, taste, exclude, 12);
  }, [fans.data, discover.data, discover.error, seeds.length, genres.length, ready, map, taste, exclude]);

  if (!seeds.length && !genres.length) return null;
  if (picks && !picks.length) return null;

  return (
    <section className="reveal">
      <SectionHeader
        jp="おすすめ"
        title="For you"
        aside={
          <span className="hidden text-xs text-mute sm:inline">
            {genres.length ? `Tuned to ${genres.slice(0, 2).join(", ")}` : "From your favourites"}
          </span>
        }
      />
      {!picks ? (
        <RailSkeleton />
      ) : (
        <Rail>
          {picks.map((c, i) => (
            <RailItem key={c.anime.id}>
              <RecCard c={c} index={i} />
            </RailItem>
          ))}
        </Rail>
      )}
    </section>
  );
}

/**
 * Discovery on an anime page: what fans of this show also watch (AniList community picks) and other
 * well-rated anime with the same genres and themes, minus its own franchise (that lives in the strip above).
 */
export function SimilarAnime({ anime }: { anime: AnimeDetail }) {
  const { taste, exclude } = useTaste();
  const { franchise } = useFranchise(anime.id);
  const family = useMemo(() => new Set([anime.id, ...(franchise?.allIds ?? [])]), [anime.id, franchise]);

  const themeVars = useMemo(() => {
    // Lead with the genres you like most; the anime's top themes keep it specific.
    const g = [...anime.genres].sort((a, b) => (taste.genres.get(b) ?? 0) - (taste.genres.get(a) ?? 0)).slice(0, 2);
    return { genres: g, tags: anime.tags.slice(0, 2), exclude: [...family].slice(0, 80), page: 1 };
  }, [anime, taste, family]);
  const themed = useAniList<{ Page: MediaPage }>(themeVars.genres.length ? DISCOVER_QUERY : null, themeVars);

  const fans = useMemo(() => {
    const pool = new Map<number, Candidate>();
    for (const r of anime.recommendations) {
      if (family.has(r.id)) continue;
      pool.set(r.id, {
        anime: r,
        reason: r.rating > 50 ? `${r.rating} fans recommend` : tasteReason(r, taste),
        boost: Math.min(1, r.rating / 120),
      });
    }
    return rank(pool, taste, new Set(), 12);
  }, [anime.recommendations, family, taste]);

  const similar = useMemo(() => {
    if (!themed.data) return undefined;
    const pool = new Map<number, Candidate>();
    const fanIds = new Set(fans.map((c) => c.anime.id));
    for (const a of toAnimeList(themed.data.Page.media)) {
      if (family.has(a.id) || fanIds.has(a.id)) continue;
      const shared = a.genres.filter((g) => anime.genres.includes(g));
      pool.set(a.id, {
        anime: a,
        reason: shared.length ? `Also ${shared.slice(0, 2).join(", ").toLowerCase()}` : "Similar themes",
        boost: 0,
      });
    }
    return rank(pool, taste, exclude, 12);
  }, [themed.data, family, fans, anime.genres, taste, exclude]);

  return (
    <>
      {fans.length > 0 && (
        <section className="reveal">
          <SectionHeader jp="おすすめ" title="Fans also watch" />
          <Rail>
            {fans.map((c, i) => (
              <RailItem key={c.anime.id}>
                <RecCard c={c} index={i} />
              </RailItem>
            ))}
          </Rail>
        </section>
      )}
      {(similar === undefined && themeVars.genres.length) || (similar && similar.length > 0) ? (
        <section className="reveal">
          <SectionHeader
            jp="同類"
            title="Same themes"
            aside={<span className="text-xs text-mute">{themeVars.tags.join(" · ")}</span>}
          />
          {!similar ? (
            <RailSkeleton />
          ) : (
            <Rail>
              {similar.map((c, i) => (
                <RailItem key={c.anime.id}>
                  <RecCard c={c} index={i} />
                </RailItem>
              ))}
            </Rail>
          )}
        </section>
      ) : null}
    </>
  );
}
