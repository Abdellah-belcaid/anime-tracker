import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLibrary } from "../context/library";
import { useTaste } from "../hooks/useTaste";
import { useAniList } from "../hooks/useAniList";
import { TONIGHT_QUERY, toAnimeList, type MediaPage } from "../api/queries";
import type { LibraryEntry } from "../db/db";
import { unwatchedCount } from "../lib/stats";
import { tasteMatch } from "../lib/taste";
import { displayTitle } from "../lib/format";
import { tap } from "../lib/haptics";
import type { Anime } from "../types/anime";
import Modal from "./Modal";
import { IconArrowRight } from "./Icons";

type Time = "short" | "hour" | "night";
type Mood = "any" | "laugh" | "thrill" | "feel" | "calm" | "think";

const TIMES: { id: Time; label: string; jp: string; minutes: number; formats: string[] }[] = [
  { id: "short", label: "20 minutes", jp: "少し", minutes: 25, formats: ["TV", "TV_SHORT", "ONA"] },
  { id: "hour", label: "About an hour", jp: "一時間", minutes: 65, formats: ["TV", "ONA"] },
  { id: "night", label: "Movie night", jp: "夜長", minutes: 150, formats: ["MOVIE"] },
];

const MOODS: { id: Mood; label: string; kanji: string; genres: string[] }[] = [
  { id: "any", label: "Surprise me", kanji: "任", genres: [] },
  { id: "laugh", label: "Laugh", kanji: "笑", genres: ["Comedy", "Slice of Life"] },
  { id: "thrill", label: "Thrill", kanji: "燃", genres: ["Action", "Adventure", "Thriller"] },
  { id: "feel", label: "Feel", kanji: "泣", genres: ["Drama", "Romance"] },
  { id: "calm", label: "Unwind", kanji: "癒", genres: ["Slice of Life", "Music", "Fantasy"] },
  { id: "think", label: "Think", kanji: "謎", genres: ["Mystery", "Psychological", "Sci-Fi"] },
];

interface Pick {
  id: number;
  title: string;
  image: string;
  reason: string;
  score: number;
}

/** How much of a shelf entry fits in the time you have, and why it's a good pick tonight. */
function fromShelf(e: LibraryEntry, time: (typeof TIMES)[number], genres: string[]): Pick | null {
  if (e.status === "completed" || e.status === "dropped") return null;
  const isMovie = e.type === "Movie";
  if (time.id === "night" ? !isMovie && e.status !== "watching" : isMovie) return null;

  const len = e.durationMin ?? 24;
  const left = e.episodes ? e.episodes - e.progress : 99;
  const fits = isMovie ? 1 : Math.max(1, Math.min(left, Math.floor(time.minutes / len)));
  if (left <= 0) return null;
  const fresh = unwatchedCount(e);
  const moodHit = genres.length ? e.genres.filter((g) => genres.includes(g)).length : 1;
  if (genres.length && !moodHit) return null;

  const reason = isMovie
    ? `Movie · ${len >= 60 ? `${Math.floor(len / 60)}h ${len % 60}m` : `${len} min`}`
    : e.status === "watching"
      ? `${fits} episode${fits > 1 ? "s" : ""} fit${fits > 1 ? "" : "s"} · you're on ep ${e.progress}${fresh ? ` · 新 ${fresh} new` : ""}`
      : `${fits} episode${fits > 1 ? "s" : ""} to start · on your plan`;
  return {
    id: e.id,
    title: displayTitle(e),
    image: e.image,
    reason,
    score:
      (e.status === "watching" ? 3 : e.status === "planned" ? 1.5 : 1) +
      moodHit +
      (fresh ? 2 : 0) +
      (e.score ?? 0) / 10,
  };
}

/** 今夜 What should I watch tonight? Pick the time you have and a mood; Kiroku suggests three. */
export default function Tonight({ onClose }: { onClose: () => void }) {
  const { list } = useLibrary();
  const { taste, exclude } = useTaste();
  const [time, setTime] = useState<Time>("hour");
  const [mood, setMood] = useState<Mood>("any");
  const t = TIMES.find((x) => x.id === time)!;
  const m = MOODS.find((x) => x.id === mood)!;

  const shelf = useMemo(
    () =>
      list
        .map((e) => fromShelf(e, t, m.genres))
        .filter((p): p is Pick => !!p)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3),
    [list, t, m],
  );

  // Not enough on the shelf? Fill up with highly rated anime that fit the time and mood.
  const need = 3 - shelf.length;
  const remote = useAniList<{ Page: MediaPage }>(need > 0 ? TONIGHT_QUERY : null, {
    genres: m.genres.length ? m.genres : null,
    formats: t.formats,
    exclude: [...exclude].slice(0, 200),
  });
  const fill = useMemo(() => {
    if (need <= 0) return [];
    return toAnimeList(remote.data?.Page.media)
      .sort((a: Anime, b: Anime) => tasteMatch(b, taste) - tasteMatch(a, taste))
      .slice(0, need)
      .map<Pick>((a) => ({
        id: a.id,
        title: displayTitle(a),
        image: a.imageMd || a.image,
        score: 0,
        reason:
          time === "night"
            ? `New for you · ${a.duration ? `${a.duration} min` : "movie"} · ★ ${a.score?.toFixed(1) ?? "—"}`
            : `New for you · ${a.episodes ? `${a.episodes} ep` : "series"} · ★ ${a.score?.toFixed(1) ?? "—"}`,
      }));
  }, [remote.data, need, taste, time]);

  const picks = [...shelf, ...fill];

  return (
    <Modal onClose={onClose} label="Tonight" sheet className="max-w-lg">
      <p className="eyebrow">今夜 · Tonight</p>
      <h2 className="mt-2 font-serif text-3xl">What should I watch?</h2>

      <p className="mt-5 mb-2 text-xs text-mute">How much time do you have?</p>
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-paper p-1">
        {TIMES.map((x) => (
          <button
            key={x.id}
            onClick={() => {
              tap();
              setTime(x.id);
            }}
            aria-pressed={time === x.id}
            className={`rounded-xl px-2 py-2.5 text-center text-sm transition active:scale-95 ${
              time === x.id ? "bg-kinu text-sumi shadow-sm" : "text-mute hover:text-sumi"
            }`}
          >
            <span className="block font-serif text-xs text-shu">{x.jp}</span>
            {x.label}
          </button>
        ))}
      </div>

      <p className="mt-5 mb-2 text-xs text-mute">And the mood?</p>
      <div className="flex flex-wrap gap-1.5">
        {MOODS.map((x) => (
          <button
            key={x.id}
            onClick={() => {
              tap();
              setMood(x.id);
            }}
            aria-pressed={mood === x.id}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition active:scale-95 ${
              mood === x.id ? "border-transparent bg-sumi text-washi" : "border-line text-sumi-2 hover:border-sumi-2/30"
            }`}
          >
            <span className="font-serif">{x.kanji}</span> {x.label}
          </button>
        ))}
      </div>

      <ol className="mt-6 space-y-2" key={`${time}-${mood}`}>
        {picks.map((p, i) => (
          <li key={p.id} className="animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
            <Link
              to={`/anime/${p.id}`}
              viewTransition
              onClick={onClose}
              data-ripple
              className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-kinu/80 p-2.5 transition hover:border-sumi-2/30 active:scale-[0.99]"
            >
              <span className="w-6 shrink-0 text-center font-serif text-xl text-shu">{["一", "二", "三"][i]}</span>
              <img src={p.image} alt="" className="h-16 w-11 shrink-0 rounded-md object-cover" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm font-medium">{p.title}</span>
                <span className="line-clamp-1 text-xs text-mute">{p.reason}</span>
              </span>
              <IconArrowRight size={16} className="text-mute transition group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
        {!picks.length &&
          (remote.loading ? (
            <li className="py-6 text-center text-sm text-mute">Looking for the right one…</li>
          ) : (
            <li className="py-6 text-center text-sm text-mute">Nothing fits that mood yet. Try another one.</li>
          ))}
      </ol>
    </Modal>
  );
}
