import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Franchise as FranchiseRecord, type FranchiseKind, type FranchiseMember } from "../db/db";
import { useLibrary } from "../context/library";
import { useToast } from "../context/toast";
import { useAniList } from "../hooks/useAniList";
import { useDebounce } from "../hooks/useDebounce";
import { SEARCH_QUERY, toAnimeList, type SearchData } from "../api/queries";
import {
  KIND_META,
  addMember,
  buildFranchise,
  detachMember,
  franchiseName,
  franchiseProgress,
  isCore,
  memberTitle,
  memberToAnime,
  reattachMember,
  renameFranchise,
  watchOrder,
} from "../lib/franchise";
import { addToLibrary } from "../db/library";
import { displayTitle, kanjiNumber } from "../lib/format";
import QuickAdd from "../components/StatusMenu";
import { NewBadge, ProgressBar, ProgressStepper } from "../components/LibraryControls";
import ProgressRing from "../components/ProgressRing";
import { EmptyState } from "../components/States";
import { Loader } from "../components/Brand";
import Modal from "../components/Modal";
import { IconArrowRight, IconChevronLeft, IconPen, IconPlus, IconSearch, IconX } from "../components/Icons";

type View = "grouped" | "order";

function MemberRow({
  m,
  f,
  index,
  showKind,
}: {
  m: FranchiseMember;
  f: FranchiseRecord;
  index: number;
  showKind?: boolean;
}) {
  const { map } = useLibrary();
  const toast = useToast();
  const entry = map.get(m.id);
  return (
    <li
      className="group flex animate-fade-up items-center gap-3 rounded-2xl border border-line/80 bg-kinu/80 p-2.5 transition hover:border-sumi-2/20 sm:gap-4 sm:p-3"
      style={{ animationDelay: `${Math.min(index, 14) * 35}ms` }}
    >
      <span className="hidden w-7 shrink-0 text-center font-serif text-lg text-mute/60 sm:block">
        {kanjiNumber(index + 1)}
      </span>
      <Link
        to={`/anime/${m.id}`}
        viewTransition
        style={{ backgroundColor: m.color ?? undefined }}
        className="shrink-0 overflow-hidden rounded-md ring-1 ring-line/70 transition active:scale-95"
      >
        <img src={m.image} alt="" loading="lazy" className="h-[84px] w-[58px] object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          to={`/anime/${m.id}`}
          viewTransition
          className="line-clamp-2 text-sm leading-snug font-medium hover:text-shu"
        >
          {memberTitle(m, f.members)}
        </Link>
        <p className="mt-0.5 line-clamp-1 text-xs text-mute">
          {[
            showKind ? KIND_META[m.kind].label.replace(" (optional)", "") : null,
            m.type,
            m.format !== "MOVIE" && m.episodes ? `${m.episodes} ep` : null,
            m.year ?? "TBA",
            m.status === "Upcoming" ? "upcoming" : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {entry ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {m.format !== "MOVIE" && <ProgressStepper entry={entry} size="sm" />}
            <NewBadge entry={entry} />
            {m.format === "MOVIE" && entry.status !== "completed" && (
              <span className="text-xs text-mute">Not watched</span>
            )}
          </div>
        ) : (
          m.kind === "recap" && <p className="mt-1 text-[0.68rem] text-mute">Recap: safe to skip</p>
        )}
        {entry && m.episodes && m.format !== "MOVIE" ? (
          <ProgressBar value={entry.progress} max={m.episodes} className="mt-2 max-w-48" />
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-center gap-2">
        <QuickAdd anime={memberToAnime(m)} />
        <button
          onClick={async () => {
            await detachMember(f.id, m.id);
            toast(`Removed from ${franchiseName(f)}`, { label: "Undo", run: () => reattachMember(f.id, m.id) });
          }}
          aria-label={`Remove ${memberTitle(m, f.members)} from this franchise`}
          title="Not part of this franchise"
          className="grid h-8 w-8 place-items-center rounded-full text-mute opacity-60 transition hover:bg-paper hover:text-shu hover:opacity-100"
        >
          <IconX size={14} />
        </button>
      </div>
    </li>
  );
}

function AddEntry({ f, onClose }: { f: FranchiseRecord; onClose: () => void }) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const debounced = useDebounce(q.trim(), 350);
  const res = useAniList<SearchData>(debounced.length >= 2 ? SEARCH_QUERY : null, {
    page: 1,
    search: debounced,
    sort: ["SEARCH_MATCH"],
  });
  const ids = new Set(f.memberIds);
  const results = toAnimeList(res.data?.Page.media).slice(0, 8);

  return (
    <Modal onClose={onClose} label="Add to franchise" className="max-w-lg">
      <p className="eyebrow">追加 · Add an entry</p>
      <h2 className="mt-2 font-serif text-2xl">Add to {franchiseName(f)}</h2>
      <p className="mt-1 text-sm text-mute">For seasons or movies AniList doesn't link together.</p>
      <form onSubmit={(e: FormEvent) => e.preventDefault()} className="relative mt-5">
        <IconSearch size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mute" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search anime"
          className="field pl-10"
        />
      </form>
      <ul className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto">
        {results.map((a) => (
          <li key={a.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-paper/60">
            <img src={a.imageMd} alt="" className="h-14 w-10 rounded object-cover" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-sm">{displayTitle(a)}</p>
              <p className="text-xs text-mute">{[a.type, a.year].filter(Boolean).join(" · ")}</p>
            </div>
            {ids.has(a.id) ? (
              <span className="text-xs text-mute">Already in</span>
            ) : (
              <button
                disabled={busy === a.id}
                onClick={async () => {
                  setBusy(a.id);
                  try {
                    await addMember(f.id, a.id);
                    toast(`Added ${displayTitle(a)}`);
                  } catch (e) {
                    toast(e instanceof Error ? e.message : "Couldn't add it.");
                  } finally {
                    setBusy(null);
                  }
                }}
                className="btn btn-line text-xs"
              >
                <IconPlus size={14} /> Add
              </button>
            )}
          </li>
        ))}
        {debounced.length >= 2 && res.loading && <li className="p-2 text-xs text-mute">Searching…</li>}
      </ul>
    </Modal>
  );
}

/** 系譜 One page for a whole franchise: progress, watch order, and every season, movie and special. */
export default function Franchise() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const f = useLiveQuery(() => db.franchises.get(id), [id]);
  const { map } = useLibrary();
  const toast = useToast();
  const [view, setView] = useState<View>("grouped");
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const data = useMemo(() => {
    if (!f) return null;
    const order = watchOrder(f);
    const groups = (Object.keys(KIND_META) as FranchiseKind[])
      .map((k) => ({ kind: k, items: order.filter((m) => m.kind === k) }))
      .filter((g) => g.items.length);
    const detached = f.members.filter((m) => f.excluded.includes(m.id));
    return { order, groups, detached, progress: franchiseProgress(f, map) };
  }, [f, map]);

  if (f === undefined) return <Loader label="Unrolling the scroll" />;
  if (!f || !data) {
    return (
      <div className="shell py-20">
        <EmptyState
          glyph="迷"
          title="Franchise not found"
          body="Open any anime and its franchise is built automatically."
          action={
            <Link to="/browse" className="btn btn-ink">
              Browse anime
            </Link>
          }
        />
      </div>
    );
  }

  const { progress } = data;
  const name = franchiseName(f);
  const unplanned = data.order.filter((m) => isCore(m) && !map.has(m.id) && m.status !== "Upcoming");

  async function planAll() {
    for (const m of unplanned) await addToLibrary(memberToAnime(m), "planned");
    toast(`Planned ${unplanned.length} ${unplanned.length === 1 ? "entry" : "entries"}`);
  }

  async function refresh() {
    setRefreshing(true);
    try {
      await buildFranchise(f!.id);
      toast("Franchise refreshed from AniList");
    } catch {
      toast("Couldn't refresh. Try again later.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="relative">
      {/* Atmosphere: banner + the franchise colour */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden">
        {f.banner ? (
          <img src={f.banner} alt="" className="h-full w-full object-cover opacity-35 saturate-[.9]" />
        ) : (
          <img src={f.image} alt="" className="h-full w-full scale-110 object-cover opacity-20 blur-3xl" />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(120% 80% at 80% 0%, color-mix(in srgb, ${f.color ?? "var(--color-shu)"} 28%, transparent), transparent 60%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-washi/10 via-washi/70 to-washi" />
      </div>

      <div className="shell relative py-8">
        <button
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/library"))}
          className="inline-flex items-center gap-1 rounded-full bg-washi/70 px-3 py-1.5 text-sm text-sumi-2 backdrop-blur transition hover:text-sumi"
        >
          <IconChevronLeft size={16} /> Back
        </button>

        <header className="mt-10 flex animate-fade-up flex-col gap-6 sm:flex-row sm:items-end">
          <img
            src={f.image}
            alt=""
            className="hidden h-48 w-32 shrink-0 rounded-lg object-cover shadow-[0_30px_60px_-30px_rgb(34_32_28/0.6)] ring-1 ring-line sm:block"
          />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">系譜 · Franchise</p>
            {editing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = new FormData(e.currentTarget).get("name") as string;
                  void renameFranchise(f.id, value).then(() => setEditing(false));
                }}
                className="mt-2 flex gap-2"
              >
                <input name="name" defaultValue={name} autoFocus className="field font-serif text-2xl" />
                <button className="btn btn-ink">Save</button>
              </form>
            ) : (
              <h1 className="mt-2 flex items-start gap-3 font-serif text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
                {name}
                <button
                  onClick={() => setEditing(true)}
                  aria-label="Rename franchise"
                  className="mt-2 grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute transition hover:bg-paper hover:text-sumi"
                >
                  <IconPen size={15} />
                </button>
              </h1>
            )}
            <p className="mt-2 text-sm text-mute">
              {data.order.length} entries · {progress.core} in the story · {progress.tracked} on your shelf
            </p>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-kinu/80 p-4 backdrop-blur">
            <ProgressRing value={progress.ratio} size={72} stroke={6} />
            <div className="text-sm">
              <p className="font-serif text-lg">
                {progress.complete ? "Complete 完" : `${progress.coreDone} of ${progress.core} done`}
              </p>
              <p className="text-xs text-mute">
                {progress.episodesWatched} / {progress.episodes || "?"} episodes
              </p>
            </div>
          </div>
        </header>

        {progress.next && (
          <Link
            to={`/anime/${progress.next.member.id}`}
            viewTransition
            className="group mt-8 flex animate-fade-up items-center gap-4 rounded-2xl bg-sumi p-4 text-washi transition hover:bg-sumi-2"
            style={{ animationDelay: "120ms" }}
          >
            <img src={progress.next.member.image} alt="" className="h-20 w-14 rounded-md object-cover" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.68rem] font-medium tracking-[0.2em] uppercase opacity-70">{progress.next.label}</p>
              <p className="mt-1 line-clamp-2 font-serif text-xl leading-snug">
                {memberTitle(progress.next.member, f.members)}
              </p>
            </div>
            <IconArrowRight size={20} className="transition group-hover:translate-x-1" />
          </Link>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-line bg-kinu p-0.5 text-sm">
            {(
              [
                ["grouped", "Grouped"],
                ["order", "Watch order"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`rounded-full px-4 py-1.5 transition ${view === v ? "bg-sumi text-washi" : "text-mute hover:text-sumi"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap gap-2">
            {unplanned.length > 0 && (
              <button onClick={planAll} className="btn btn-line">
                <IconPlus size={15} /> Plan {unplanned.length} more
              </button>
            )}
            <button onClick={() => setAdding(true)} className="btn btn-line">
              Add entry
            </button>
            <button onClick={refresh} disabled={refreshing} className="btn btn-ghost">
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        {view === "grouped" ? (
          <div className="mt-8 space-y-12">
            {data.groups.map((g) => (
              <section key={g.kind} className="reveal">
                <h2 className="mb-4 flex items-baseline gap-3 border-b border-line pb-2">
                  <span className="font-serif text-sm text-shu">{KIND_META[g.kind].jp}</span>
                  <span className="font-serif text-2xl">{KIND_META[g.kind].label}</span>
                  <span className="text-xs text-mute">{g.items.length}</span>
                </h2>
                <ol className="grid gap-3 lg:grid-cols-2">
                  {g.items.map((m, i) => (
                    <MemberRow key={m.id} m={m} f={f} index={i} />
                  ))}
                </ol>
              </section>
            ))}
          </div>
        ) : (
          <section className="mt-8">
            <p className="mb-4 text-sm text-mute">
              Release order: the safe default for almost every franchise. Recaps are marked as skippable.
            </p>
            <ol className="grid gap-3 lg:grid-cols-2">
              {data.order.map((m, i) => (
                <MemberRow key={m.id} m={m} f={f} index={i} showKind />
              ))}
            </ol>
          </section>
        )}

        {data.detached.length > 0 && (
          <section className="mt-14">
            <p className="eyebrow mb-3">Removed from this franchise</p>
            <ul className="flex flex-wrap gap-2">
              {data.detached.map((m) => (
                <li key={m.id} className="chip">
                  {memberTitle(m, f.members)}
                  <button onClick={() => reattachMember(f.id, m.id)} className="text-shu hover:underline">
                    Put back
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {adding && <AddEntry f={f} onClose={() => setAdding(false)} />}
    </div>
  );
}
