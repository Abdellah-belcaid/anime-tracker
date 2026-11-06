import { useState } from "react";
import { useEntry } from "../context/library";
import { useToast } from "../context/toast";
import { useScrollHide } from "../hooks/useScrollHide";
import { addToLibrary, setStatus } from "../db/library";
import { STATUSES, STATUS_META, type WatchStatus } from "../lib/status";
import { tap } from "../lib/haptics";
import type { Anime } from "../types/anime";
import { ProgressStepper } from "./LibraryControls";
import { IconCheck, IconPlus } from "./Icons";
import Modal from "./Modal";

/**
 * Phone-only action bar pinned above the tab bar on an anime page: status and the episode stepper are always
 * one thumb away, however far you scroll. It follows the tab bar when that slides away.
 */
export default function MobileActionBar({ anime }: { anime: Anime }) {
  const entry = useEntry(anime.id);
  const toast = useToast();
  const hidden = useScrollHide();
  const [picking, setPicking] = useState(false);
  const meta = entry ? STATUS_META[entry.status] : null;

  async function choose(s: WatchStatus) {
    tap(12);
    setPicking(false);
    if (entry) await setStatus(anime.id, s);
    else await addToLibrary(anime, s);
    toast(`${entry ? "Moved to" : "Added to"} ${STATUS_META[s].label}`);
  }

  return (
    <>
      <div
        className={`fixed inset-x-3 z-30 transition-[bottom] duration-300 md:hidden ${
          hidden
            ? "bottom-[calc(var(--safe-area-inset-bottom,env(safe-area-inset-bottom))+0.75rem)]"
            : "bottom-[calc(var(--safe-area-inset-bottom,env(safe-area-inset-bottom))+5.25rem)]"
        }`}
      >
        <div className="flex animate-[sheet-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both] items-center gap-2 rounded-2xl border border-line/80 bg-kinu/95 p-2 shadow-[0_18px_40px_-16px_rgb(34_32_28/0.5)] backdrop-blur-xl">
          {entry ? (
            <>
              <button
                onClick={() => setPicking(true)}
                className={`inline-flex h-10 min-w-0 items-center gap-2 rounded-xl px-3 text-sm font-medium transition active:scale-95 ${meta!.bg} ${meta!.text}`}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${meta!.dot}`} />
                <span className="truncate">{meta!.short}</span>
              </button>
              <div className="ml-auto" onClick={() => tap()}>
                <ProgressStepper entry={entry} />
              </div>
            </>
          ) : (
            <>
              <button onClick={() => choose("planned")} className="btn btn-ink h-10 flex-1">
                <IconPlus size={16} /> Plan to watch
              </button>
              <button onClick={() => setPicking(true)} className="btn btn-line h-10" aria-label="More statuses">
                More
              </button>
            </>
          )}
        </div>
      </div>

      {picking && (
        <Modal onClose={() => setPicking(false)} label="Set status" sheet className="max-w-sm">
          <p className="eyebrow">状態 · Status</p>
          <p className="mt-1 line-clamp-1 font-serif text-xl">{anime.title_english || anime.title}</p>
          <ul className="mt-4 space-y-1.5">
            {STATUSES.map((s) => {
              const m = STATUS_META[s];
              const on = entry?.status === s;
              return (
                <li key={s}>
                  <button
                    onClick={() => choose(s)}
                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left transition active:scale-[0.98] ${
                      on ? `${m.bg} ${m.text} font-medium` : "hover:bg-paper"
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${m.dot}`} />
                    <span className="flex-1">{m.label}</span>
                    <span className="font-serif text-xs opacity-70">{m.jp}</span>
                    {on && <IconCheck size={16} />}
                  </button>
                </li>
              );
            })}
          </ul>
        </Modal>
      )}
    </>
  );
}
