import { useEffect, useRef, useState } from "react";
import { useEntry } from "../context/library";
import { useToast } from "../context/toast";
import {
  addToLibrary,
  refreshMeta,
  removeFromLibrary,
  restoreEntry,
  setNotes,
  setScore,
  setStatus,
  toggleFavorite,
} from "../db/library";
import { STATUSES, STATUS_META } from "../lib/status";
import { displayTitle } from "../lib/format";
import type { Anime } from "../types/anime";
import { ProgressBar, ProgressStepper } from "./LibraryControls";
import { Stamp } from "./Brand";
import CollectionPicker from "./CollectionPicker";
import { IconHeart, IconPlus, IconTrash } from "./Icons";

const SCORE_WORDS: Record<number, string> = {
  1: "Appalling",
  2: "Horrible",
  3: "Very bad",
  4: "Bad",
  5: "Average",
  6: "Fine",
  7: "Good",
  8: "Very good",
  9: "Great",
  10: "Masterpiece",
};

/** True for a moment right after the status changes to completed. */
function useCompletionStamp(status: string | undefined) {
  const [show, setShow] = useState(false);
  const prev = useRef(status);
  useEffect(() => {
    const was = prev.current;
    prev.current = status;
    if (!was || was === status || status !== "completed") return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 1800);
    return () => clearTimeout(t);
  }, [status]);
  return show;
}

export default function LibraryPanel({ anime }: { anime: Anime }) {
  const entry = useEntry(anime.id);
  const toast = useToast();
  const [notes, setLocalNotes] = useState(entry?.notes ?? "");
  const [hover, setHover] = useState<number | null>(null);

  const stamped = useCompletionStamp(entry?.status);

  useEffect(() => setLocalNotes(entry?.notes ?? ""), [entry?.notes]);
  useEffect(() => {
    if (entry) void refreshMeta(anime);
    // only when the anime data changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anime]);

  if (!entry) {
    return (
      <div className="card p-5">
        <p className="font-serif text-lg">Add to your shelf</p>
        <p className="mt-1 text-xs text-mute">Saved privately in this browser.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={async () => {
              await addToLibrary(anime, "planned");
              toast("Added to Plan to watch");
            }}
            className="btn btn-ink col-span-2"
          >
            <IconPlus size={16} /> Plan to watch
          </button>
          <button
            onClick={async () => {
              await addToLibrary(anime, "watching");
              toast("Added to Watching");
            }}
            className="btn btn-line"
          >
            Watching
          </button>
          <button
            onClick={async () => {
              await addToLibrary(anime, "completed");
              toast("Added to Completed");
            }}
            className="btn btn-line"
          >
            Completed
          </button>
        </div>
      </div>
    );
  }

  const shownScore = hover ?? entry.score;

  return (
    <div className="card relative animate-fade-in space-y-6 p-5">
      {stamped && (
        <div className="absolute inset-0 z-10 grid place-items-center">
          <Stamp />
        </div>
      )}
      <div className="flex items-center justify-between">
        <p className="eyebrow">On your shelf</p>
        <button
          onClick={async () => {
            const fav = await toggleFavorite(entry.id);
            toast(fav ? "Added to favourites ♥" : "Removed from favourites");
          }}
          aria-pressed={entry.favorite}
          aria-label="Favourite"
          className={`grid h-9 w-9 place-items-center rounded-full transition ${
            entry.favorite ? "bg-shu-soft text-shu" : "text-mute hover:bg-paper hover:text-shu"
          }`}
        >
          <IconHeart size={18} filled={entry.favorite} />
        </button>
      </div>

      <div>
        <p className="mb-2 text-xs text-mute">Status</p>
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => {
            const m = STATUS_META[s];
            const on = entry.status === s;
            return (
              <button
                key={s}
                onClick={() => setStatus(entry.id, s)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                  on
                    ? `${m.bg} ${m.text} border-transparent font-medium`
                    : "border-line text-sumi-2 hover:border-sumi-2/30"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
                {m.short}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between text-xs text-mute">
          <span>Episodes</span>
          {entry.episodes && <span>{Math.round((entry.progress / entry.episodes) * 100)}%</span>}
        </div>
        <ProgressStepper entry={entry} />
        <ProgressBar value={entry.progress} max={entry.episodes} className="mt-3" />
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between text-xs">
          <span className="text-mute">Your score</span>
          <span className="font-serif text-sumi-2">
            {shownScore ? `${shownScore} · ${SCORE_WORDS[shownScore]}` : "Not rated"}
          </span>
        </div>
        <div className="flex gap-1" onMouseLeave={() => setHover(null)}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
            const lit = shownScore != null && n <= shownScore;
            return (
              <button
                key={n}
                onMouseEnter={() => setHover(n)}
                onClick={() => setScore(entry.id, entry.score === n ? null : n)}
                aria-label={`Rate ${n}`}
                className={`h-7 flex-1 rounded-sm text-[0.65rem] tabular-nums transition ${
                  lit ? "bg-shu text-snow" : "bg-paper text-mute hover:bg-line"
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>

      <CollectionPicker anime={anime} />

      <div>
        <label htmlFor="notes" className="mb-2 block text-xs text-mute">
          Notes
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setLocalNotes(e.target.value)}
          onBlur={() => notes !== entry.notes && setNotes(entry.id, notes).then(() => toast("Notes saved"))}
          rows={3}
          placeholder="Thoughts, favourite episode, where you left off…"
          className="w-full resize-y rounded-xl border border-line bg-washi/60 px-3 py-2.5 text-sm leading-relaxed transition outline-none placeholder:text-mute focus:border-sumi-2/30 focus:bg-kinu"
        />
      </div>

      <div className="flex items-center justify-between border-t border-line pt-4 text-xs text-mute">
        <span>Added {new Date(entry.addedAt).toLocaleDateString()}</span>
        <button
          onClick={async () => {
            const removed = await removeFromLibrary(entry.id);
            if (removed) toast(`Removed ${displayTitle(anime)}`, { label: "Undo", run: () => restoreEntry(removed) });
          }}
          className="inline-flex items-center gap-1.5 text-mute transition hover:text-shu"
        >
          <IconTrash size={14} /> Remove
        </button>
      </div>
    </div>
  );
}
