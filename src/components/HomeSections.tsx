import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { useLibrary } from "../context/library";
import { franchiseName, franchiseProgress, memberTitle } from "../lib/franchise";
import { clock, countdown, displayTitle } from "../lib/format";
import { SectionHeader } from "./States";
import { IconArrowRight, IconClock } from "./Icons";
import ProgressRing from "./ProgressRing";

/**
 * 次 "Up next in your franchises": for every franchise you've started, the next season or movie you haven't
 * begun yet. Shows that are already in "Continue watching" are left out.
 */
export function UpNext() {
  const { list, map } = useLibrary();
  const ids = useMemo(() => list.map((e) => e.id), [list]);
  const franchises = useLiveQuery(() => db.franchises.where("memberIds").anyOf(ids).toArray(), [ids]);

  const items = useMemo(() => {
    const seen = new Set<number>();
    return (franchises ?? [])
      .filter((f) => !seen.has(f.id) && seen.add(f.id) && f.memberIds.length > 1)
      .map((f) => ({ f, p: franchiseProgress(f, map) }))
      .filter(({ p }) => p.next && p.coreDone > 0 && !["watching", "on_hold"].includes(p.next.entry?.status ?? ""))
      .sort((a, b) => b.p.ratio - a.p.ratio)
      .slice(0, 6);
  }, [franchises, map]);

  if (!items.length) return null;
  return (
    <section className="reveal">
      <SectionHeader jp="次" title="Up next in your franchises" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ f, p }, i) => (
          <Link
            key={f.id}
            to={`/anime/${p.next!.member.id}`}
            viewTransition
            className="group relative flex animate-fade-up items-center gap-4 overflow-hidden rounded-2xl border border-line/80 bg-kinu/80 p-3 transition hover:border-sumi-2/25 active:scale-[0.99]"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100"
              style={{
                background: `radial-gradient(80% 120% at 0% 50%, color-mix(in srgb, ${p.next!.member.color ?? "var(--color-shu)"} 18%, transparent), transparent)`,
              }}
            />
            <img
              src={p.next!.member.image}
              alt=""
              loading="lazy"
              className="relative h-24 w-16 rounded-md object-cover ring-1 ring-line"
            />
            <div className="relative min-w-0 flex-1">
              <p className="line-clamp-1 font-serif text-xs text-shu">{franchiseName(f)}</p>
              <p className="mt-0.5 line-clamp-2 text-sm leading-snug font-medium">
                {memberTitle(p.next!.member, f.members)}
              </p>
              <p className="mt-1 text-xs text-mute">
                {p.next!.label} · {p.coreDone}/{p.core} done
              </p>
            </div>
            <ProgressRing value={p.ratio} size={44} stroke={4} className="relative" />
          </Link>
        ))}
      </div>
    </section>
  );
}

/** 今週 New episodes of your shows over the next 7 days, from cached airing info (works offline). */
export function ThisWeek() {
  const { list } = useLibrary();
  const items = useMemo(() => {
    const now = Date.now() / 1000;
    return list
      .filter((e) => (e.status === "watching" || e.status === "planned") && e.nextAiring)
      .filter((e) => e.nextAiring!.airingAt > now && e.nextAiring!.airingAt < now + 7 * 86400)
      .sort((a, b) => a.nextAiring!.airingAt - b.nextAiring!.airingAt)
      .slice(0, 8);
  }, [list]);

  if (!items.length) return null;
  return (
    <section className="reveal">
      <SectionHeader
        jp="今週"
        title="This week on your shelf"
        aside={
          <Link to="/schedule?mine=1" viewTransition className="text-sm text-mute hover:text-sumi">
            Full schedule →
          </Link>
        }
      />
      <ol className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4">
        {items.map((e, i) => {
          const at = new Date(e.nextAiring!.airingAt * 1000);
          return (
            <li
              key={e.id}
              className="w-64 shrink-0 animate-fade-up snap-start sm:w-auto"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <Link
                to={`/anime/${e.id}`}
                viewTransition
                className="group flex items-center gap-3 rounded-2xl border border-line/80 bg-kinu/80 p-2.5 transition hover:border-sumi-2/25 active:scale-[0.99]"
              >
                <div className="grid w-12 shrink-0 place-items-center rounded-xl bg-paper py-2 text-center">
                  <span className="font-serif text-[0.65rem] text-shu">
                    {at.toLocaleDateString(undefined, { weekday: "short" })}
                  </span>
                  <span className="font-serif text-lg leading-none">{at.getDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-medium group-hover:text-shu">{displayTitle(e)}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-mute">
                    <IconClock size={12} /> Ep {e.nextAiring!.episode} · {clock(e.nextAiring!.airingAt)} · in{" "}
                    {countdown(e.nextAiring!.airingAt)}
                  </p>
                </div>
                <IconArrowRight size={14} className="shrink-0 text-mute transition group-hover:translate-x-0.5" />
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
