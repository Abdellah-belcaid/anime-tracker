import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAniList } from "../hooks/useAniList";
import { gql } from "../api/anilist";
import { HOME_QUERY, RANDOM_QUERY, toAnimeList, type HomeData, type RandomData } from "../api/queries";
import { ForYou } from "../components/Recommendations";
import { ThisWeek, UpNext } from "../components/HomeSections";
import { useLibrary } from "../context/library";
import { STATUS_META } from "../lib/status";
import { compact, countdown, currentSeason, displayTitle, kanjiNumber } from "../lib/format";
import type { Anime } from "../types/anime";
import AnimeCard, { CardSkeleton, RailGrid } from "../components/AnimeCard";
import { EntryRow } from "../components/LibraryControls";
import { ErrorState, SectionHeader } from "../components/States";
import { IconArrowRight, IconSearch, IconShuffle, IconStar } from "../components/Icons";
import Particles from "../components/Particles";
import Omikuji from "../components/Omikuji";
import Tonight from "../components/Tonight";
import Shrine from "../components/mascots/Shrine";
import { BushidoMarquee, Kamon, KatanaDivider, ShojiDoors } from "../components/Ornaments";

function Hero({ season }: { season: Anime[] }) {
  const navigate = useNavigate();
  const { list } = useLibrary();
  const [q, setQ] = useState("");
  const [rolling, setRolling] = useState(false);
  const [omikuji, setOmikuji] = useState(false);
  const [tonight, setTonight] = useState(false);
  const s = currentSeason();

  const picks = useMemo(() => season.slice(0, 3), [season]);

  const counts = (["watching", "completed", "planned"] as const).map((k) => ({
    k,
    n: list.filter((e) => e.status === k).length,
  }));

  function submit(e: FormEvent) {
    e.preventDefault();
    if (q.trim()) navigate(`/browse?q=${encodeURIComponent(q.trim())}`);
  }

  async function surprise() {
    setRolling(true);
    try {
      const page = 1 + Math.floor(Math.random() * 800);
      const r = await gql<RandomData>(RANDOM_QUERY, { page }, { fresh: true });
      const id = r.Page.media[0]?.id;
      if (id) navigate(`/anime/${id}`);
      else setRolling(false);
    } catch {
      setRolling(false);
    }
  }

  return (
    <section className="relative overflow-hidden">
      <div className="seigaiha pointer-events-none absolute right-0 bottom-0 h-64 w-full [mask-image:linear-gradient(to_top,black,transparent)] opacity-40" />
      {/* Two slow, drifting glows in the theme's colour: the hero breathes without moving the content. */}
      <div aria-hidden className="calm-hide pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute top-10 -right-24 h-[30rem] w-[30rem] rounded-full opacity-[0.13] blur-3xl"
          style={{ background: "var(--palette-glow, var(--color-shu))", animation: "drift 22s ease-in-out infinite" }}
        />
        <div
          className="absolute -bottom-32 left-[-10%] h-[24rem] w-[24rem] rounded-full opacity-[0.08] blur-3xl"
          style={{ background: "var(--color-sakura)", animation: "drift 28s ease-in-out -9s infinite reverse" }}
        />
      </div>
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -left-10 animate-fade-in font-serif text-[18rem] leading-none text-transparent opacity-60 select-none sm:text-[26rem]"
        style={{ WebkitTextStroke: "1.5px var(--color-line)", animationDuration: "2.4s" }}
      >
        侍
      </span>
      <Particles />
      {omikuji && <Omikuji onClose={() => setOmikuji(false)} />}
      {tonight && <Tonight onClose={() => setTonight(false)} />}

      <div className="shell relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div className="animate-fade-up">
          <p className="eyebrow flex items-center gap-3">
            <span className="h-px w-8 bg-mute/60" />
            {s.label} {s.year} · {s.jp}の季節
          </p>
          <h1 className="mt-6 font-serif text-[2.75rem] leading-[1.08] font-semibold tracking-tight sm:text-6xl lg:text-[4.4rem]">
            <span className="line-mask">
              <span style={{ animationDelay: "120ms" }}>Keep the stories</span>
            </span>
            <span className="line-mask">
              <span style={{ animationDelay: "240ms" }}>
                you{" "}
                <span className="relative text-shu">
                  watch
                  <span className="absolute -bottom-1 left-0 h-[3px] w-full origin-left animate-[draw-line_1.2s_.9s_cubic-bezier(.65,0,.35,1)_both] rounded-full bg-shu/30" />
                </span>
                .
              </span>
            </span>
          </h1>
          <p className="mt-6 max-w-md leading-relaxed text-sumi-2">
            A quiet notebook for your anime. Track episodes, rate and write notes, and see what is airing this season.
          </p>

          <form
            onSubmit={submit}
            className="mt-9 flex max-w-lg items-center gap-2 rounded-full border border-line bg-kinu p-1.5 shadow-[0_18px_40px_-28px_rgb(34_32_28/0.45)] transition focus-within:border-sumi-2/30"
          >
            <IconSearch size={18} className="ml-3 shrink-0 text-mute" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Frieren, Mushishi, Ping Pong…"
              aria-label="Search anime"
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-mute"
            />
            <button className="btn btn-ink">Search</button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <button
              onClick={surprise}
              disabled={rolling}
              className="inline-flex items-center gap-2 text-sumi-2 transition hover:text-shu"
            >
              <IconShuffle size={16} className={rolling ? "animate-spin" : ""} />
              おまかせ — surprise me
            </button>
            <button
              onClick={() => setOmikuji(true)}
              className="inline-flex items-center gap-2 text-sumi-2 transition hover:text-shu"
            >
              <span className="font-serif">籤</span> Draw a fortune
            </button>
            <button
              onClick={() => setTonight(true)}
              className="inline-flex items-center gap-2 text-sumi-2 transition hover:text-shu"
            >
              <span className="font-serif">今夜</span> What to watch tonight
            </button>
            <Link to="/browse" className="inline-flex items-center gap-2 text-sumi-2 transition hover:text-shu">
              Browse everything <IconArrowRight size={15} />
            </Link>
          </div>

          {list.length > 0 && (
            <dl className="mt-10 flex gap-8 border-t border-line pt-6">
              {counts.map(({ k, n }) => (
                <div key={k}>
                  <dt className="font-serif text-xs text-mute">{STATUS_META[k].jp}</dt>
                  <dd className="mt-1 font-serif text-2xl tabular-nums">{n}</dd>
                  <dd className="text-xs text-mute">{STATUS_META[k].short}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {/* Poster stack */}
        <div className="relative mx-auto hidden h-[460px] w-full max-w-[480px] sm:block">
          <Kamon className="pointer-events-none absolute top-1/2 left-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 text-line" />
          <ShojiDoors />
          <span className="tate absolute top-2 -right-8 z-30 font-serif text-sm tracking-[0.5em] text-mute">
            今期のアニメ
          </span>
          {picks.length === 0
            ? [0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`skeleton absolute aspect-[2/3] w-[46%] rounded-lg ${["top-10 left-[6%]", "top-0 left-[30%]", "top-16 left-[50%]"][i]}`}
                />
              ))
            : picks.map((a, i) => (
                <Link
                  key={a.id}
                  to={`/anime/${a.id}`}
                  className={`group absolute w-[44%] animate-fade-up ${["top-14 left-[4%] z-10", "top-0 left-[28%] z-20", "top-20 left-[50%] z-10"][i]}`}
                  style={{ animationDelay: `${200 + i * 140}ms` }}
                >
                  <div
                    className="animate-float"
                    style={{ ["--r" as string]: `${[-5, 1.5, 6][i]}deg`, animationDelay: `${i * -2.3}s` }}
                  >
                    <div
                      style={{ backgroundColor: a.color ?? undefined }}
                      className="overflow-hidden rounded-lg bg-paper shadow-[0_30px_60px_-30px_rgb(34_32_28/0.6)] ring-1 ring-sumi/5 transition duration-500 group-hover:-translate-y-2"
                    >
                      <img src={a.image} alt={displayTitle(a)} className="aspect-[2/3] w-full object-cover" />
                    </div>
                    {i === 1 && (
                      <div className="mt-3 rounded-lg bg-kinu/90 px-3 py-2 text-xs shadow-sm ring-1 ring-line backdrop-blur">
                        <p className="line-clamp-1 font-medium">{displayTitle(a)}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-mute">
                          <IconStar size={11} filled className="text-kincha" /> {a.score?.toFixed(1) ?? "—"} ·{" "}
                          {compact(a.members)} members
                        </p>
                      </div>
                    )}
                  </div>
                </Link>
              ))}
          <span className="absolute bottom-4 left-0 grid h-14 w-14 rotate-[-8deg] place-items-center rounded-lg border-2 border-shu/70 font-serif text-xl text-shu/80">
            {s.jp}
          </span>
        </div>
      </div>
    </section>
  );
}

function RankedList({ items }: { items: Anime[] }) {
  return (
    <ol className="grid gap-x-10 sm:grid-cols-2">
      {items.map((a, i) => (
        <li key={a.id} className="animate-fade-up" style={{ animationDelay: `${i * 45}ms` }}>
          <Link
            to={`/anime/${a.id}`}
            viewTransition
            className="group flex items-center gap-5 border-b border-line/70 py-4"
          >
            <span
              title={`#${i + 1}`}
              className="w-10 text-center font-serif text-3xl leading-none text-sumi/45 transition group-hover:text-shu"
            >
              {kanjiNumber(i + 1)}
              <span className="mt-1 block font-sans text-[0.6rem] text-mute tabular-nums">#{i + 1}</span>
            </span>
            <img
              src={a.imageMd}
              alt=""
              loading="lazy"
              className="h-16 w-11 shrink-0 rounded object-cover ring-1 ring-line"
            />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-sm font-medium transition group-hover:text-shu">{displayTitle(a)}</p>
              <p className="mt-1 line-clamp-1 text-xs text-mute">
                {a.nextAiring
                  ? `Ep ${a.nextAiring.episode} in ${countdown(a.nextAiring.airingAt)}`
                  : [a.type, a.studios[0], a.genres.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}
              </p>
            </div>
            <span className="flex items-center gap-1 text-sm tabular-nums">
              <IconStar size={13} filled className="text-kincha" />
              {a.score?.toFixed(1) ?? "—"}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function Grid({
  data,
  loading,
  error,
  retry,
  count = 12,
}: {
  data?: Anime[];
  loading: boolean;
  error?: string;
  retry: () => void;
  count?: number;
}) {
  if (error) return <ErrorState message={error} onRetry={retry} />;
  return (
    <RailGrid>
      {loading || !data
        ? Array.from({ length: count }, (_, i) => <CardSkeleton key={i} />)
        : data.slice(0, count).map((a, i) => <AnimeCard key={a.id} anime={a} index={i} />)}
    </RailGrid>
  );
}

export default function Home() {
  const { list } = useLibrary();
  const s = currentSeason();
  const home = useAniList<HomeData>(HOME_QUERY, { season: s.api, year: s.year });
  const lists = useMemo(
    () =>
      home.data && {
        season: toAnimeList(home.data.season.media),
        trending: toAnimeList(home.data.trending.media),
        upcoming: toAnimeList(home.data.upcoming.media),
        classics: toAnimeList(home.data.classics.media),
      },
    [home.data],
  );
  const state = { loading: home.loading, error: home.error, retry: home.retry };
  const continuing = useMemo(
    () =>
      list
        .filter((e) => e.status === "watching")
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 4),
    [list],
  );

  return (
    <>
      <Hero season={lists?.season ?? []} />
      <BushidoMarquee />

      <div className="shell mt-12 space-y-14 sm:mt-20 sm:space-y-20">
        <Shrine />
        {continuing.length > 0 && (
          <section className="reveal">
            <SectionHeader
              jp="続き"
              title="Continue watching"
              aside={
                <Link to="/library?status=watching" className="text-sm text-mute hover:text-sumi">
                  All →
                </Link>
              }
            />
            <div className="grid gap-3 md:grid-cols-2">
              {continuing.map((e, i) => (
                <EntryRow key={e.id} entry={e} index={i} />
              ))}
            </div>
          </section>
        )}

        <ThisWeek />

        <UpNext />

        <ForYou />

        <section className="reveal">
          <SectionHeader
            jp="今期"
            title={`${s.label} ${s.year}`}
            aside={
              <Link to="/schedule" className="text-sm text-mute hover:text-sumi">
                Weekly schedule →
              </Link>
            }
          />
          <Grid data={lists?.season} {...state} />
        </section>

        <KatanaDivider />

        <section className="reveal">
          <SectionHeader jp="番付" title="Trending this week" />
          {home.error ? (
            <ErrorState message={home.error} onRetry={home.retry} />
          ) : lists ? (
            <RankedList items={lists.trending} />
          ) : (
            <div className="grid gap-x-10 sm:grid-cols-2">
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="skeleton my-3 h-16 rounded-lg" />
              ))}
            </div>
          )}
        </section>

        <section className="reveal">
          <SectionHeader
            jp="近日"
            title="Coming soon"
            aside={
              <Link to="/browse?status=upcoming" className="text-sm text-mute hover:text-sumi">
                More →
              </Link>
            }
          />
          <Grid data={lists?.upcoming} {...state} />
        </section>

        <section className="reveal">
          <SectionHeader jp="名作" title="Timeless classics" />
          <Grid data={lists?.classics} {...state} />
        </section>
      </div>
    </>
  );
}
