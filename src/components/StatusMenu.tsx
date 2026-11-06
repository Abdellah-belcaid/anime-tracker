import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useEntry } from "../context/library";
import { useToast } from "../context/toast";
import { addToLibrary, removeFromLibrary, restoreEntry, setStatus } from "../db/library";
import { STATUSES, STATUS_META, type WatchStatus } from "../lib/status";
import { displayTitle } from "../lib/format";
import { tap } from "../lib/haptics";
import type { Anime } from "../types/anime";
import { IconCheck, IconPlus, IconTrash } from "./Icons";
import Modal from "./Modal";

const MENU_W = 192;
const MENU_H = 260;
const isPhone = () => window.matchMedia("(max-width: 639px)").matches;

/**
 * Small round "+" button on cards. On phones it opens a bottom sheet with big touch targets;
 * on larger screens a popover rendered in a portal (so scrolling rails can't clip it) that flips
 * below the button when there's no room above.
 */
export default function QuickAdd({ anime }: { anime: Anime; align?: "left" | "right" }) {
  const entry = useEntry(anime.id);
  const toast = useToast();
  const [open, setOpen] = useState<null | "sheet" | "popover">(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(null), []);

  // Place the popover next to the button, inside the viewport.
  useLayoutEffect(() => {
    if (open !== "popover" || !button.current) return;
    const r = button.current.getBoundingClientRect();
    const above = r.top > MENU_H + 16;
    setPos({
      top: above ? r.top - MENU_H - 8 : r.bottom + 8,
      left: Math.min(window.innerWidth - MENU_W - 8, Math.max(8, r.right - MENU_W)),
    });
  }, [open]);

  // Close the popover on outside click, Escape, scroll or resize (its position would go stale).
  useEffect(() => {
    if (open !== "popover") return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !button.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  async function choose(s: WatchStatus) {
    tap(12);
    close();
    if (entry) await setStatus(anime.id, s);
    else await addToLibrary(anime, s);
    toast(`${entry ? "Moved to" : "Added to"} ${STATUS_META[s].label}`);
  }

  async function remove() {
    close();
    const removed = await removeFromLibrary(anime.id);
    if (removed) toast(`Removed ${displayTitle(anime)}`, { label: "Undo", run: () => restoreEntry(removed) });
  }

  const meta = entry ? STATUS_META[entry.status] : null;
  const big = open === "sheet";

  const options = (
    <>
      {STATUSES.map((s) => {
        const m = STATUS_META[s];
        const active = entry?.status === s;
        return (
          <button
            key={s}
            role="menuitem"
            onClick={() => choose(s)}
            className={`flex w-full items-center gap-3 rounded-xl text-left transition active:scale-[0.98] ${
              big ? "px-4 py-3.5 text-base" : "gap-2.5 rounded-lg px-2.5 py-1.5 text-sm"
            } ${active ? `${m.bg} ${m.text} font-medium` : "text-sumi-2 hover:bg-paper"}`}
          >
            <span className={`${big ? "h-2.5 w-2.5" : "h-2 w-2"} rounded-full ${m.dot}`} />
            <span className="flex-1">{m.label}</span>
            <span className="font-serif text-xs opacity-70">{m.jp}</span>
            {active && <IconCheck size={big ? 16 : 14} />}
          </button>
        );
      })}
      {entry && (
        <>
          <div className="my-1 h-px bg-line" />
          <button
            role="menuitem"
            onClick={remove}
            className={`flex w-full items-center gap-2.5 text-left text-shu transition hover:bg-shu-soft ${
              big ? "rounded-xl px-4 py-3.5" : "rounded-lg px-2.5 py-1.5 text-sm"
            }`}
          >
            <IconTrash size={big ? 16 : 14} /> Remove from shelf
          </button>
        </>
      )}
    </>
  );

  return (
    <div className="relative">
      <button
        ref={button}
        onClick={() => {
          tap();
          setOpen((o) => (o ? null : isPhone() ? "sheet" : "popover"));
        }}
        aria-label={entry ? `In library: ${meta!.label}` : "Add to library"}
        aria-expanded={!!open}
        aria-haspopup="menu"
        className={`grid h-9 w-9 place-items-center rounded-full border transition duration-200 active:scale-90 sm:h-8 sm:w-8 ${
          entry
            ? `${meta!.bg} ${meta!.text} border-transparent`
            : "border-line bg-kinu text-sumi-2 hover:border-sumi hover:bg-sumi hover:text-washi"
        }`}
      >
        {entry ? <IconCheck size={15} /> : <IconPlus size={15} />}
      </button>

      {open === "sheet" && (
        <Modal onClose={close} label={entry ? "Move to" : "Add to"} sheet className="max-w-sm">
          <div className="flex items-center gap-3 pr-8">
            <img src={anime.imageMd || anime.image} alt="" className="h-16 w-11 shrink-0 rounded-md object-cover" />
            <div className="min-w-0">
              <p className="eyebrow">{entry ? "Move to" : "Add to"}</p>
              <p className="mt-1 line-clamp-2 font-serif text-lg leading-snug">{displayTitle(anime)}</p>
            </div>
          </div>
          <div role="menu" className="mt-4 space-y-1">
            {options}
          </div>
        </Modal>
      )}

      {open === "popover" &&
        pos &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            style={{ top: pos.top, left: pos.left, width: MENU_W }}
            className="fixed z-[70] animate-pop rounded-xl border border-line bg-kinu p-1.5 shadow-[0_18px_50px_-18px_rgb(34_32_28/0.35)]"
          >
            <p className="px-2.5 pt-1 pb-1.5 text-[0.65rem] tracking-[0.2em] text-mute uppercase">
              {entry ? "Move to" : "Add to"}
            </p>
            {options}
          </div>,
          document.body,
        )}
    </div>
  );
}
