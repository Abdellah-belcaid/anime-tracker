import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Franchise, type LibraryEntry } from "../db/db";
import { useLibrary } from "../context/library";
import { buildFranchise, franchiseName, franchiseProgress, memberTitle } from "../lib/franchise";
import { STATUS_META } from "../lib/status";
import ProgressRing from "./ProgressRing";
import { EntryRow } from "./LibraryControls";

interface Group {
  franchise: Franchise;
  entries: LibraryEntry[];
}

/** Stacked posters + progress for one franchise on your shelf. */
function FranchiseCard({ group, index }: { group: Group; index: number }) {
  const { map } = useLibrary();
  const { franchise: f, entries } = group;
  const p = franchiseProgress(f, map);
  const covers = entries.slice(0, 3);
  return (
    <Link
      to={`/franchise/${f.id}`}
      viewTransition
      className="group flex animate-fade-up items-center gap-4 rounded-2xl border border-line/80 bg-kinu/80 p-3 transition hover:border-sumi-2/25 hover:bg-kinu active:scale-[0.99] sm:p-4"
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
    >
      <div className="relative h-[96px] w-[86px] shrink-0">
        {covers.map((e, i) => (
          <img
            key={e.id}
            src={e.image}
            alt=""
            loading="lazy"
            className="absolute top-0 h-[90px] w-[62px] rounded-md object-cover shadow-md ring-1 ring-line transition duration-500 group-hover:rotate-0"
            style={{
              left: i * 12,
              zIndex: 3 - i,
              rotate: `${(i - 1) * 6}deg`,
              translate: `0 ${i * 3}px`,
              opacity: 1 - i * 0.15,
            }}
          />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-serif text-[0.68rem] text-shu">系譜 · {entries.length} on your shelf</p>
        <p className="mt-0.5 line-clamp-1 font-serif text-lg">{franchiseName(f)}</p>
        <p className="text-xs text-mute">
          {p.coreDone}/{p.core} story entries · {p.episodesWatched}/{p.episodes || "?"} ep
        </p>
        {p.next && (
          <p className="mt-1.5 line-clamp-1 text-xs">
            <span className="text-shu">{p.next.label}:</span>{" "}
            <span className="text-sumi-2">{memberTitle(p.next.member, f.members)}</span>
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-1">
          {entries.slice(0, 4).map((e) => (
            <span key={e.id} className={`h-1.5 w-6 rounded-full ${STATUS_META[e.status].dot}`} title={e.title} />
          ))}
        </div>
      </div>
      <ProgressRing value={p.ratio} size={52} />
    </Link>
  );
}

/** Library view that folds seasons, movies and specials of the same franchise into one card. */
export default function FranchiseShelf({ entries }: { entries: LibraryEntry[] }) {
  const ids = useMemo(() => entries.map((e) => e.id), [entries]);
  const franchises = useLiveQuery(() => db.franchises.where("memberIds").anyOf(ids).toArray(), [ids]);
  const [organizing, setOrganizing] = useState<{ done: number; total: number } | null>(null);

  const { groups, singles, unknown } = useMemo(() => {
    const owner = new Map<number, Franchise>();
    for (const f of franchises ?? []) for (const id of f.memberIds) owner.set(id, f);
    const byId = new Map<number, Group>();
    const singles: LibraryEntry[] = [];
    const unknown: LibraryEntry[] = [];
    for (const e of entries) {
      const f = owner.get(e.id);
      if (!f) unknown.push(e);
      else if (f.memberIds.length <= 1) singles.push(e);
      else {
        const g = byId.get(f.id) ?? { franchise: f, entries: [] };
        g.entries.push(e);
        byId.set(f.id, g);
      }
    }
    const groups = [...byId.values()].sort(
      (a, b) => Math.max(...b.entries.map((e) => e.updatedAt)) - Math.max(...a.entries.map((e) => e.updatedAt)),
    );
    return { groups, singles, unknown };
  }, [franchises, entries]);

  /** Build franchises for shows that don't have one yet. One build covers every season it finds. */
  async function organize() {
    const queue = [...unknown];
    const covered = new Set<number>();
    setOrganizing({ done: 0, total: queue.length });
    let done = 0;
    for (const e of queue) {
      if (!covered.has(e.id)) {
        try {
          const f = await buildFranchise(e.id);
          f.allIds.forEach((id) => covered.add(id));
        } catch {
          /* skip this one; it stays ungrouped */
        }
      }
      setOrganizing({ done: ++done, total: queue.length });
    }
    setOrganizing(null);
  }

  if (!franchises) return null;

  return (
    <div className="space-y-8">
      {unknown.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-line p-4">
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium">
              {unknown.length} {unknown.length === 1 ? "show isn't" : "shows aren't"} grouped yet
            </p>
            <p className="text-xs text-mute">Kiroku looks up their seasons, movies and specials on AniList.</p>
          </div>
          {organizing ? (
            <div className="flex min-w-40 items-center gap-3 text-xs text-mute">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper">
                <div
                  className="h-full rounded-full bg-shu transition-[width] duration-500"
                  style={{ width: `${(organizing.done / organizing.total) * 100}%` }}
                />
              </div>
              {organizing.done}/{organizing.total}
            </div>
          ) : (
            <button onClick={organize} className="btn btn-ink">
              Organize my shelf
            </button>
          )}
        </div>
      )}

      {groups.length > 0 && (
        <div className="grid gap-3 lg:grid-cols-2">
          {groups.map((g, i) => (
            <FranchiseCard key={g.franchise.id} group={g} index={i} />
          ))}
        </div>
      )}

      {singles.length + unknown.length > 0 && (
        <div>
          {groups.length > 0 && <p className="eyebrow mb-3">Standalone</p>}
          <div className="grid gap-3 lg:grid-cols-2">
            {[...singles, ...unknown].map((e, i) => (
              <EntryRow key={e.id} entry={e} index={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
