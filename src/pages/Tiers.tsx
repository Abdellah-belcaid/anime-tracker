import { useMemo, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { useLibrary } from "../context/library";
import { setTier } from "../db/library";
import { TIERS, type LibraryEntry, type Tier } from "../db/db";
import { exportableSrc, saveNodeAsImage } from "../lib/saveFile";
import { useToast } from "../context/toast";
import { EmptyState } from "../components/States";
import { IconDownload } from "../components/Icons";
import { Hanko } from "../components/Brand";

const TIER_STYLE: Record<Tier, { bg: string; jp: string; label: string }> = {
  S: { bg: "bg-shu text-snow", jp: "神", label: "Divine" },
  A: { bg: "bg-kincha text-snow", jp: "優", label: "Excellent" },
  B: { bg: "bg-matcha text-snow", jp: "良", label: "Good" },
  C: { bg: "bg-ai text-snow", jp: "可", label: "Fine" },
  D: { bg: "bg-nezumi text-snow", jp: "凡", label: "Forgettable" },
};

function Poster({ e, selected, onSelect }: { e: LibraryEntry; selected: boolean; onSelect: () => void }) {
  return (
    <button
      draggable
      onDragStart={(ev) => ev.dataTransfer.setData("text/plain", String(e.id))}
      onClick={onSelect}
      title={e.title_english || e.title}
      aria-pressed={selected}
      className={`relative h-[92px] w-[62px] shrink-0 animate-pop overflow-hidden rounded-md ring-1 transition duration-300 hover:-translate-y-0.5 ${
        selected ? "-translate-y-1 shadow-lg ring-2 ring-shu" : "ring-line"
      }`}
    >
      <img
        src={exportableSrc(e.image)}
        alt={e.title_english || e.title}
        crossOrigin="anonymous"
        className="h-full w-full object-cover"
      />
    </button>
  );
}

/** 番付 Rank your shelf S → D. Tap a poster, then a row (or drag on desktop). */
export default function Tiers() {
  const { list } = useLibrary();
  const toast = useToast();
  const board = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [over, setOver] = useState<Tier | "pool" | null>(null);

  const pool = useMemo(() => list.filter((e) => !e.tier && e.status !== "planned"), [list]);
  const rows = useMemo(
    () => Object.fromEntries(TIERS.map((t) => [t, list.filter((e) => e.tier === t)])) as Record<Tier, LibraryEntry[]>,
    [list],
  );

  async function place(tier: Tier | null, id = selected) {
    if (id == null) return;
    await setTier(id, tier);
    setSelected(null);
  }

  const dropProps = (target: Tier | "pool") => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setOver(target);
    },
    onDragLeave: () => setOver(null),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOver(null);
      void place(target === "pool" ? null : target, Number(e.dataTransfer.getData("text/plain")));
    },
    onClick: () => selected != null && place(target === "pool" ? null : target),
  });

  async function save() {
    if (!board.current) return;
    try {
      await saveNodeAsImage(board.current, "kiroku-tier-list.png");
    } catch {
      toast("Couldn't create the image. Try again.");
    }
  }

  const ranked = TIERS.some((t) => rows[t].length);

  return (
    <div className="shell py-12">
      <header className="flex animate-fade-up flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">番付 · Tier list</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Rank your shelf</h1>
          <p className="mt-2 text-sm text-mute">Tap a poster, then tap a row. On a computer you can also drag.</p>
        </div>
        <button onClick={save} disabled={!ranked} className="btn btn-ink">
          <IconDownload size={15} /> Save image
        </button>
      </header>

      {list.filter((e) => e.status !== "planned").length === 0 ? (
        <div className="card mt-10">
          <EmptyState
            title="Nothing to rank yet"
            body="Shows you're watching or have finished can be ranked here."
            action={
              <Link to="/library" className="btn btn-ink">
                Open your shelf
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div ref={board} className="mt-10 overflow-hidden rounded-2xl border border-line bg-kinu">
            {TIERS.map((t, i) => (
              <div
                key={t}
                {...dropProps(t)}
                className={`flex min-h-[108px] animate-fade-up border-b border-line transition last:border-b-0 ${
                  over === t || (selected != null && "cursor-pointer") ? "bg-paper/60" : ""
                }`}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className={`flex w-20 shrink-0 flex-col items-center justify-center sm:w-24 ${TIER_STYLE[t].bg}`}>
                  <span className="font-serif text-3xl leading-none">{t}</span>
                  <span className="mt-1 font-serif text-xs opacity-80">
                    {TIER_STYLE[t].jp} · {TIER_STYLE[t].label}
                  </span>
                </div>
                <div className="flex flex-1 flex-wrap content-center gap-2 p-2">
                  {rows[t].map((e) => (
                    <Poster
                      key={e.id}
                      e={e}
                      selected={selected === e.id}
                      onSelect={() => setSelected(selected === e.id ? null : e.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex items-center justify-end gap-2 border-t border-line px-3 py-2 text-[0.65rem] text-mute">
              <Hanko size={16} /> Kiroku 記録
            </div>
          </div>

          <section
            {...dropProps("pool")}
            className={`mt-8 rounded-2xl border border-dashed p-4 transition ${over === "pool" ? "border-shu bg-shu-soft/40" : "border-line"}`}
          >
            <p className="eyebrow mb-3">未 · Unranked ({pool.length})</p>
            <div className="flex flex-wrap gap-2">
              {pool.map((e) => (
                <Poster
                  key={e.id}
                  e={e}
                  selected={selected === e.id}
                  onSelect={() => setSelected(selected === e.id ? null : e.id)}
                />
              ))}
              {!pool.length && <p className="text-sm text-mute">Everything is ranked. Tap a poster to move it.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
