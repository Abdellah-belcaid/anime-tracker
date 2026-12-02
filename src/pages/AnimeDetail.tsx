import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAniList } from "../hooks/useAniList";
import { DETAIL_QUERY, toDetail, type DetailData } from "../api/queries";
import { compact, countdown, displayTitle, number, seasonLabel } from "../lib/format";
import type { AnimeDetail as Detail, DetailPreviewState } from "../types/anime";
import LibraryPanel from "../components/LibraryPanel";
import FranchiseStrip from "../components/FranchiseStrip";
import MobileActionBar from "../components/MobileActionBar";
import { SimilarAnime } from "../components/Recommendations";
import { Loader } from "../components/Brand";
import { ErrorState, SectionHeader } from "../components/States";
import { IconChevronLeft, IconClock, IconExternal, IconStar } from "../components/Icons";

function Stat({ label, value, jp }: { label: string; value: string; jp: string }) {
  return (
    <div className="px-4 py-3 sm:px-5">
      <p className="flex items-baseline gap-1.5 text-[0.68rem] text-mute">
        <span className="font-serif">{jp}</span> {label}
      </p>
      <p className="mt-0.5 font-serif text-xl tabular-nums">{value}</p>
    </div>
  );
}

function Synopsis({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 520;
  return (
    <div>
      <p className={`leading-[1.95] whitespace-pre-line text-sumi-2 ${!open && long ? "line-clamp-6" : ""}`}>{text}</p>
      {long && (
        <button onClick={() => setOpen((o) => !o)} className="mt-2 text-sm text-shu hover:underline">
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}

/** The detail poster. Its view-transition name pairs with the card the user clicked. */
function Poster({ image, color, alt }: { image: string; color: string | null; alt: string }) {
  return (
    <div
      style={{ backgroundColor: color ?? undefined, viewTransitionName: "poster" }}
      className="w-full overflow-hidden rounded-lg shadow-[0_30px_60px_-30px_rgb(34_32_28/0.6)] ring-1 ring-line"
    >
      <img src={image} alt={alt} className="aspect-[2/3] w-full object-cover" />
    </div>
  );
}

/** Shown while loading when we arrived from a card: same layout, real poster, ensō in place of the text. */
function Preview({ preview }: { preview: NonNullable<DetailPreviewState["preview"]> }) {
  return (
    <div className="shell py-8">
      <div className="h-[34px]" />
      <div className="mt-8 grid gap-10 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr] lg:gap-14">
        <aside className="space-y-5">
          <div className="mx-auto w-40 md:w-full">
            <Poster image={preview.image} color={preview.color} alt={displayTitle(preview)} />
          </div>
          <div className="skeleton h-40 rounded-2xl" />
        </aside>
        <div className="md:pt-24">
          <h1 className="font-serif text-4xl leading-tight font-semibold tracking-tight lg:text-5xl">
            {displayTitle(preview)}
          </h1>
          <Loader label="Opening the scroll" />
        </div>
      </div>
    </div>
  );
}

function Body({ a }: { a: Detail }) {
  const navigate = useNavigate();
  const title = displayTitle(a);
  const chips = [
    a.type,
    a.episodes ? `${a.episodes} episodes` : null,
    a.duration ? `${a.duration} min / ep` : null,
    seasonLabel(a.season, a.year),
    a.status,
  ].filter(Boolean) as string[];

  return (
    <article className="relative pb-[calc(var(--sab)+6rem)] md:pb-0">
      {/* Soft banner wash, tinted with the poster's own colour */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden md:h-[460px]">
        {a.banner ? (
          <img src={a.banner} alt="" className="h-full w-full object-cover opacity-30 saturate-[.8]" />
        ) : (
          <img
            src={a.image}
            alt=""
            className="h-full w-full scale-110 object-cover opacity-[0.18] blur-3xl saturate-50"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(110% 70% at 85% 0%, color-mix(in srgb, ${a.color ?? "var(--color-shu)"} 30%, transparent), transparent 65%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-washi/10 via-washi/70 to-washi" />
      </div>

      <div className="shell relative py-8">
        {a.title_japanese && (
          <span
            aria-hidden
            className="tate pointer-events-none absolute top-24 right-2 hidden max-h-[38rem] animate-fade-in overflow-hidden font-serif text-7xl leading-none tracking-[0.15em] text-sumi/[0.06] select-none xl:block"
            style={{ animationDuration: "1.6s" }}
          >
            {a.title_japanese}
          </span>
        )}
        <button
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/browse"))}
          className="inline-flex items-center gap-1 rounded-full bg-washi/70 px-3 py-1.5 text-sm text-sumi-2 backdrop-blur transition hover:text-sumi"
        >
          <IconChevronLeft size={16} /> Back
        </button>

        {/* Phone hero: poster beside the title, like a native app header */}
        <div className="mt-6 flex animate-fade-up items-end gap-4 md:hidden">
          <div className="w-32 shrink-0">
            <Poster image={a.image} color={a.color} alt={title} />
          </div>
          <div className="min-w-0 pb-1">
            {a.title_japanese && <p className="line-clamp-1 font-serif text-sm text-shu/90">{a.title_japanese}</p>}
            <h1 className="mt-1 line-clamp-4 font-serif text-[1.7rem] leading-[1.15] font-semibold tracking-tight">
              {title}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm">
              <IconStar size={15} filled className="text-kincha" />
              <span className="font-serif text-lg tabular-nums">{a.score?.toFixed(1) ?? "—"}</span>
              <span className="text-xs text-mute">· {[a.type, a.year].filter(Boolean).join(" · ")}</span>
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-10 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr] lg:gap-14">
          <aside className="order-last space-y-5 md:sticky md:top-24 md:order-none md:self-start">
            <div className="hidden md:block">
              <Poster image={a.image} color={a.color} alt={title} />
            </div>
            <LibraryPanel anime={a} />
          </aside>

          <div className="min-w-0 space-y-14">
            <header className="animate-fade-up md:pt-24" style={{ animationDelay: "80ms" }}>
              <div className="hidden md:block">
                {a.title_japanese && <p className="font-serif text-lg text-shu/90">{a.title_japanese}</p>}
                <h1 className="mt-2 font-serif text-4xl leading-tight font-semibold tracking-tight lg:text-5xl">
                  {title}
                </h1>
              </div>
              {a.title_english && a.title !== a.title_english && <p className="mt-2 text-sm text-mute">{a.title}</p>}

              <div className="mt-5 flex flex-wrap gap-2">
                {chips.map((c) => (
                  <span key={c} className="chip">
                    {c}
                  </span>
                ))}
              </div>

              {a.nextAiring && (
                <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-ai-soft px-3.5 py-1.5 text-sm text-ai">
                  <IconClock size={15} />
                  Episode {a.nextAiring.episode} airs in {countdown(a.nextAiring.airingAt)}
                  <span className="text-ai/60">
                    ·{" "}
                    {new Date(a.nextAiring.airingAt * 1000).toLocaleString([], {
                      weekday: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </p>
              )}

              <div className="mt-7 flex flex-wrap items-center divide-x divide-line border-y border-line">
                <div className="flex items-center gap-3 py-3 pr-5">
                  <IconStar size={26} filled className="text-kincha" />
                  <div>
                    <p className="font-serif text-3xl leading-none tabular-nums">{a.score?.toFixed(1) ?? "—"}</p>
                    <p className="mt-1 text-[0.68rem] text-mute">community score</p>
                  </div>
                </div>
                <Stat jp="順位" label="Rank" value={a.rank ? `#${number(a.rank)}` : "—"} />
                <Stat jp="人気" label="Popularity" value={a.popularRank ? `#${number(a.popularRank)}` : "—"} />
                <Stat jp="会員" label="Members" value={compact(a.members)} />
                <Stat jp="好き" label="Favourites" value={compact(a.favourites)} />
              </div>
            </header>

            <FranchiseStrip animeId={a.id} />

            {a.synopsis && (
              <section className="reveal">
                <SectionHeader jp="あらすじ" title="Story" />
                <Synopsis text={a.synopsis} />
              </section>
            )}

            <section className="reveal grid gap-8 sm:grid-cols-2">
              <div className="space-y-5">
                {a.genres.length > 0 && (
                  <div>
                    <p className="eyebrow mb-3">Genres</p>
                    <div className="flex flex-wrap gap-2">
                      {a.genres.map((g) => (
                        <Link
                          key={g}
                          to={`/browse?genre=${encodeURIComponent(g)}`}
                          className="chip transition hover:border-sumi hover:text-sumi"
                        >
                          {g}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                {a.tags.length > 0 && (
                  <div>
                    <p className="eyebrow mb-3">Themes</p>
                    <div className="flex flex-wrap gap-2">
                      {a.tags.map((t) => (
                        <span key={t} className="chip bg-transparent">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <dl className="grid grid-cols-[auto_1fr] content-start gap-x-6 gap-y-2.5 text-sm">
                {a.studios.length > 0 && (
                  <>
                    <dt className="text-mute">Studio</dt>
                    <dd>{a.studios.join(", ")}</dd>
                  </>
                )}
                {a.source && (
                  <>
                    <dt className="text-mute">Source</dt>
                    <dd>{a.source}</dd>
                  </>
                )}
                {a.aired && (
                  <>
                    <dt className="text-mute">Aired</dt>
                    <dd>{a.aired}</dd>
                  </>
                )}
                {a.title_japanese && (
                  <>
                    <dt className="text-mute">Native</dt>
                    <dd className="font-serif">{a.title_japanese}</dd>
                  </>
                )}
              </dl>
            </section>

            {a.streaming.length > 0 && (
              <section className="reveal">
                <p className="eyebrow mb-3">Where to watch</p>
                <div className="flex flex-wrap gap-2">
                  {a.streaming.map((s) => (
                    <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="btn btn-line">
                      {s.name} <IconExternal size={14} />
                    </a>
                  ))}
                </div>
              </section>
            )}

            {a.trailer?.site === "youtube" && /^[w-]{11}$/.test(a.trailer.id) && (
              <section className="reveal">
                <SectionHeader jp="予告編" title="Trailer" />
                <div className="aspect-video overflow-hidden rounded-xl bg-sumi ring-1 ring-line">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${a.trailer.id}?rel=0`}
                    title={`${title} trailer`}
                    className="h-full w-full"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              </section>
            )}

            {a.characters.length > 0 && (
              <section className="reveal">
                <SectionHeader jp="登場人物" title="Characters" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {a.characters.map((c, i) => (
                    <div
                      key={c.id}
                      className="flex animate-fade-up items-center gap-3 rounded-xl border border-line/70 bg-kinu/70 p-2.5"
                      style={{ animationDelay: `${i * 30}ms` }}
                    >
                      <img src={c.image} alt="" loading="lazy" className="h-14 w-10 shrink-0 rounded object-cover" />
                      <div className="min-w-0">
                        <p className="line-clamp-1 text-sm font-medium">{c.name}</p>
                        <p className="line-clamp-1 text-xs text-mute">
                          {c.role}
                          {c.va && ` · CV ${c.va}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <SimilarAnime anime={a} />

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-mute">
              <a
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-sumi"
              >
                View on AniList <IconExternal size={14} />
              </a>
              {a.idMal && (
                <a
                  href={`https://myanimelist.net/anime/${a.idMal}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-sumi"
                >
                  MyAnimeList <IconExternal size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
      <MobileActionBar anime={a} />
    </article>
  );
}

export default function AnimeDetail() {
  const { id = "" } = useParams();
  const { state } = useLocation() as { state: DetailPreviewState | null };
  const numId = Number(id);
  const { data, error, retry } = useAniList<DetailData>(Number.isFinite(numId) ? DETAIL_QUERY : null, { id: numId });
  const anime = useMemo(() => (data?.Media ? toDetail(data.Media) : undefined), [data]);

  if (error)
    return (
      <div className="shell py-20">
        <ErrorState message={error} onRetry={retry} />
      </div>
    );
  if (!anime) {
    const preview = state?.preview?.id === numId ? state.preview : undefined;
    return preview ? <Preview preview={preview} /> : <Loader label="Opening the scroll" />;
  }
  return <Body a={anime} />;
}
