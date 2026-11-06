import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAniList } from "../hooks/useAniList";
import { SCHEDULE_QUERY, toSlots, type ScheduleData } from "../api/queries";
import { useLibrary } from "../context/library";
import type { AiringSlot } from "../types/anime";
import { clock, displayTitle } from "../lib/format";
import { STATUS_META } from "../lib/status";
import QuickAdd from "../components/StatusMenu";
import { ErrorState, EmptyState } from "../components/States";
import { IconStar } from "../components/Icons";
import Switch from "../components/Switch";

const JP_DAYS = ["月", "火", "水", "木", "金", "土", "日"];

/** Monday-first days of the current week, in the viewer's local time. */
function week() {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return {
      index: i,
      date: d,
      jp: JP_DAYS[i],
      en: d.toLocaleDateString("en", { weekday: "short" }),
      isToday: d.toDateString() === now.toDateString(),
    };
  });
}

export default function Schedule() {
  const [params, setParams] = useSearchParams();
  const days = useMemo(week, []);
  const todayIndex = days.find((d) => d.isToday)!.index;
  const dayIndex = Math.min(6, Math.max(0, Number(params.get("day") ?? todayIndex)));
  const mineOnly = params.get("mine") === "1";
  const { map } = useLibrary();

  const day = days[dayIndex].date;
  const start = Math.floor(day.getTime() / 1000);
  const end = start + 86400;
  const res = useAniList<ScheduleData>(SCHEDULE_QUERY, { start: start - 1, end });

  const groups = useMemo(() => {
    if (!res.data) return [];
    const slots = toSlots(res.data)
      .filter((s) => !mineOnly || map.has(s.anime.id))
      .sort((a, b) => a.airingAt - b.airingAt || (b.anime.members ?? 0) - (a.anime.members ?? 0));
    const out = new Map<string, AiringSlot[]>();
    for (const s of slots) {
      const t = clock(s.airingAt);
      out.set(t, [...(out.get(t) ?? []), s]);
    }
    return [...out.entries()];
  }, [res.data, mineOnly, map]);

  function set(next: Record<string, string | null>) {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    setParams(p, { replace: true });
  }

  const nowSec = Date.now() / 1000;

  return (
    <div className="shell py-12">
      <header className="animate-fade-up">
        <p className="eyebrow">放送 · Schedule</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">This week on air</h1>
        <p className="mt-2 text-sm text-mute">Every new episode this week, shown in your local time.</p>
      </header>

      <div className="mt-10 grid grid-cols-7 gap-1.5 sm:gap-3">
        {days.map((d) => {
          const on = d.index === dayIndex;
          return (
            <button
              key={d.index}
              onClick={() => set({ day: d.isToday ? null : String(d.index) })}
              className={`relative flex flex-col items-center rounded-2xl border py-3 transition sm:py-4 ${
                on ? "border-sumi bg-sumi text-washi" : "border-line bg-kinu/70 text-sumi-2 hover:border-sumi-2/30"
              }`}
            >
              <span className="font-serif text-xl sm:text-2xl">{d.jp}</span>
              <span className={`mt-0.5 text-[0.62rem] tracking-wider uppercase ${on ? "text-washi/70" : "text-mute"}`}>
                {d.en} <span className="hidden sm:inline">{d.date.getDate()}</span>
              </span>
              {d.isToday && <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-shu" />}
            </button>
          );
        })}
      </div>

      <Switch checked={mineOnly} onChange={(on) => set({ mine: on ? "1" : null })} className="mt-5">
        Only shows on my shelf
      </Switch>

      <div className="mt-10">
        {res.error ? (
          <ErrorState message={res.error} onRetry={res.retry} />
        ) : !res.data ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="skeleton h-24 rounded-2xl" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <EmptyState
            glyph="静"
            title={mineOnly ? "None of your shows air this day" : "Nothing scheduled"}
            body={mineOnly ? "Turn off the filter to see everything on air." : undefined}
          />
        ) : (
          <ol className="relative">
            <span className="absolute top-2 bottom-2 left-[4.6rem] hidden w-px bg-line sm:block" />
            {groups.map(([time, list], gi) => {
              const aired = list[0].airingAt < nowSec;
              return (
                <li
                  key={time}
                  className={`relative grid animate-fade-up gap-3 pb-8 sm:grid-cols-[5.5rem_1fr] sm:gap-8 ${aired ? "opacity-60" : ""}`}
                  style={{ animationDelay: `${Math.min(gi, 12) * 45}ms` }}
                >
                  <div className="sm:pt-3 sm:text-right">
                    <p className="font-serif text-2xl tabular-nums">{time}</p>
                    <p className="text-[0.68rem] text-mute">{aired ? "aired" : "upcoming"}</p>
                    <span
                      className={`absolute top-[1.15rem] left-[4.42rem] hidden h-2.5 w-2.5 rounded-full border-2 border-washi sm:block ${aired ? "bg-mute" : "bg-shu"}`}
                    />
                  </div>
                  <div className="grid gap-3 lg:grid-cols-2">
                    {list.map(({ id, episode, anime: a }) => {
                      const entry = map.get(a.id);
                      return (
                        <div
                          key={id}
                          className="group flex items-center gap-4 rounded-2xl border border-line/80 bg-kinu/80 p-3 transition hover:border-sumi-2/20 hover:bg-kinu"
                        >
                          <Link
                            to={`/anime/${a.id}`}
                            style={{ backgroundColor: a.color ?? undefined }}
                            className="shrink-0 overflow-hidden rounded-md ring-1 ring-line/70"
                          >
                            <img
                              src={a.imageMd}
                              alt=""
                              loading="lazy"
                              className="h-[84px] w-[60px] object-cover transition duration-700 group-hover:scale-105"
                            />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/anime/${a.id}`}
                              className="line-clamp-1 text-sm font-medium transition hover:text-shu"
                            >
                              {displayTitle(a)}
                            </Link>
                            <p className="mt-1 line-clamp-1 text-xs text-mute">
                              Episode {episode}
                              {a.episodes ? ` of ${a.episodes}` : ""}
                              {a.studios[0] && ` · ${a.studios[0]}`}
                            </p>
                            <div className="mt-2 flex items-center gap-3 text-xs">
                              {a.score != null && (
                                <span className="inline-flex items-center gap-1 text-sumi-2">
                                  <IconStar size={11} filled className="text-kincha" /> {a.score.toFixed(1)}
                                </span>
                              )}
                              {entry && (
                                <span className={`inline-flex items-center gap-1.5 ${STATUS_META[entry.status].text}`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${STATUS_META[entry.status].dot}`} />
                                  {STATUS_META[entry.status].short} · ep {entry.progress}
                                </span>
                              )}
                            </div>
                          </div>
                          <QuickAdd anime={a} />
                        </div>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
