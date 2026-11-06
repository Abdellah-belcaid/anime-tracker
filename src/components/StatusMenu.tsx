import { useCallback, useRef, useState } from "react";
import { useDismiss } from "../hooks/useDismiss";
import { useEntry } from "../context/library";
import { useToast } from "../context/toast";
import { addToLibrary, removeFromLibrary, restoreEntry, setStatus } from "../db/library";
import { STATUSES, STATUS_META, type WatchStatus } from "../lib/status";
import { displayTitle } from "../lib/format";
import type { Anime } from "../types/anime";
import { IconCheck, IconPlus, IconTrash } from "./Icons";

/** Small round "+" button with a status popover, used on cards. */
export default function QuickAdd({ anime, align = "right" }: { anime: Anime; align?: "left" | "right" }) {
  const entry = useEntry(anime.id);
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  async function choose(s: WatchStatus) {
    setOpen(false);
    if (entry) await setStatus(anime.id, s);
    else await addToLibrary(anime, s);
    toast(`${entry ? "Moved to" : "Added to"} ${STATUS_META[s].label}`);
  }

  async function remove() {
    setOpen(false);
    const removed = await removeFromLibrary(anime.id);
    if (removed) toast(`Removed ${displayTitle(anime)}`, { label: "Undo", run: () => restoreEntry(removed) });
  }

  const meta = entry ? STATUS_META[entry.status] : null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={entry ? `In library: ${meta!.label}` : "Add to library"}
        aria-expanded={open}
        className={`grid h-8 w-8 place-items-center rounded-full border transition duration-200 ${
          entry
            ? `${meta!.bg} ${meta!.text} border-transparent`
            : "border-line bg-kinu text-sumi-2 hover:border-sumi hover:bg-sumi hover:text-washi"
        }`}
      >
        {entry ? <IconCheck size={15} /> : <IconPlus size={15} />}
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute bottom-full z-30 mb-2 w-48 animate-pop rounded-xl border border-line bg-kinu p-1.5 shadow-[0_18px_50px_-18px_rgb(34_32_28/0.35)] ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <p className="px-2.5 pt-1 pb-1.5 text-[0.65rem] tracking-[0.2em] text-mute uppercase">
            {entry ? "Move to" : "Add to"}
          </p>
          {STATUSES.map((s) => {
            const m = STATUS_META[s];
            const active = entry?.status === s;
            return (
              <button
                key={s}
                role="menuitem"
                onClick={() => choose(s)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition hover:bg-paper ${
                  active ? "text-sumi" : "text-sumi-2"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${m.dot}`} />
                <span className="flex-1">{m.label}</span>
                <span className="font-serif text-[0.7rem] text-mute">{m.jp}</span>
                {active && <IconCheck size={14} className={m.text} />}
              </button>
            );
          })}
          {entry && (
            <>
              <div className="my-1 h-px bg-line" />
              <button
                role="menuitem"
                onClick={remove}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm text-shu transition hover:bg-shu-soft"
              >
                <IconTrash size={14} /> Remove
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
