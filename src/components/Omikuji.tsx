import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLibrary } from "../context/library";
import { bumpMeta } from "../db/library";
import type { LibraryEntry } from "../db/db";
import { kanjiNumber } from "../lib/format";
import Modal from "./Modal";

/** Fortunes, from best to worst, with a draw weight. The lines are original to Kiroku. */
const FORTUNES = [
  {
    kanji: "大吉",
    reading: "daikichi",
    name: "Great blessing",
    weight: 15,
    line: "The stars align. Start it tonight and don't look back.",
  },
  {
    kanji: "中吉",
    reading: "chūkichi",
    name: "Middle blessing",
    weight: 20,
    line: "A fine choice. Brew some tea and settle in.",
  },
  {
    kanji: "小吉",
    reading: "shōkichi",
    name: "Small blessing",
    weight: 20,
    line: "Small joys are still joys. Try just one episode.",
  },
  { kanji: "吉", reading: "kichi", name: "Blessing", weight: 20, line: "The path is clear. The rest is up to you." },
  {
    kanji: "末吉",
    reading: "suekichi",
    name: "Future blessing",
    weight: 15,
    line: "It starts slow but blooms later. Give it three episodes.",
  },
  {
    kanji: "凶",
    reading: "kyō",
    name: "Curse",
    weight: 10,
    line: "Bad luck… tie this slip to a tree and watch it anyway.",
  },
] as const;

type Fortune = (typeof FORTUNES)[number];

function pick<T>(items: readonly T[], weight: (t: T) => number): T {
  let r = Math.random() * items.reduce((n, t) => n + weight(t), 0);
  for (const t of items) if ((r -= weight(t)) < 0) return t;
  return items[items.length - 1];
}

/** 御神籤 Shake the box, draw a stick, unfold a fortune that picks your next show. */
export default function Omikuji({ onClose }: { onClose: () => void }) {
  const { list } = useLibrary();
  const pool = useMemo(() => {
    const planned = list.filter((e) => e.status === "planned");
    return planned.length ? planned : list.filter((e) => e.status === "on_hold" || e.status === "watching");
  }, [list]);
  const [phase, setPhase] = useState<"idle" | "shaking" | "drawn">("idle");
  const [result, setResult] = useState<{ fortune: Fortune; anime: LibraryEntry; stick: number } | null>(null);

  function draw() {
    if (!pool.length || phase === "shaking") return;
    setPhase("shaking");
    setResult({
      fortune: pick(FORTUNES, (f) => f.weight),
      anime: pool[Math.floor(Math.random() * pool.length)],
      stick: 1 + Math.floor(Math.random() * 99),
    });
    void bumpMeta("omikujiDraws");
    // Pon (on the home shrine) drops a fortune slip when you draw one.
    window.dispatchEvent(new CustomEvent("kiroku:omikuji"));
    setTimeout(() => setPhase("drawn"), 1500);
  }

  return (
    <Modal onClose={onClose} label="Omikuji fortune" className="max-w-md text-center">
      <p className="eyebrow">御神籤 · Omikuji</p>
      <h2 className="mt-2 font-serif text-3xl">Let fate choose</h2>
      <p className="mt-1 text-sm text-mute">
        {pool.length
          ? `Draws from your ${pool[0].status === "planned" ? "Plan to watch" : "unfinished"} list (${pool.length}).`
          : "Add shows to Plan to watch first."}
      </p>

      {phase !== "drawn" || !result ? (
        <div className="mt-10 flex flex-col items-center">
          {/* The hexagonal fortune box */}
          <div
            className="relative h-48 w-24"
            style={{
              animation: phase === "shaking" ? "shake 0.5s ease-in-out 3" : undefined,
              transformOrigin: "50% 90%",
            }}
          >
            {phase === "shaking" && result && (
              <span
                className="absolute top-0 left-1/2 -ml-1.5 h-24 w-3 rounded-sm bg-kincha-soft ring-1 ring-kincha/50"
                style={{ animation: "stick-out 0.6s 0.9s cubic-bezier(0.22,1,0.36,1) both" }}
              />
            )}
            <div
              className="absolute inset-0 flex items-center justify-center bg-shu text-snow shadow-[inset_0_0_0_3px_rgb(0_0_0/0.12)]"
              style={{ clipPath: "polygon(25% 0, 75% 0, 100% 12%, 100% 100%, 0 100%, 0 12%)" }}
            >
              <span className="tate font-serif text-xl tracking-[0.3em]">御神籤</span>
            </div>
          </div>
          <button onClick={draw} disabled={!pool.length || phase === "shaking"} className="btn btn-shu mt-8 px-6">
            {phase === "shaking" ? "Shaking…" : "Shake the box"}
          </button>
          {!pool.length && (
            <Link to="/browse" onClick={onClose} className="mt-3 text-sm text-shu hover:underline">
              Find something to plan
            </Link>
          )}
        </div>
      ) : (
        <div
          className="shoji mx-auto mt-8 max-w-xs rounded-sm border-[3px] p-0 text-left"
          style={{ animation: "unfold 0.8s cubic-bezier(0.22,1,0.36,1) both", transformOrigin: "top" }}
        >
          <div className="bg-kinu/95 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[0.65rem] tracking-[0.25em] text-mute uppercase">
                  No. {kanjiNumber(result.stick)} · {result.fortune.reading}
                </p>
                <p className="mt-1 font-serif text-5xl text-shu">{result.fortune.kanji}</p>
                <p className="mt-1 text-sm font-medium">{result.fortune.name}</p>
              </div>
              <img src={result.anime.image} alt="" className="h-28 w-20 rounded object-cover ring-1 ring-line" />
            </div>
            <p className="mt-4 border-t border-line pt-3 text-sm leading-relaxed text-sumi-2">{result.fortune.line}</p>
            <p className="mt-3 font-serif text-lg leading-snug">{result.anime.title_english || result.anime.title}</p>
            <div className="mt-4 flex gap-2">
              <Link to={`/anime/${result.anime.id}`} viewTransition onClick={onClose} className="btn btn-ink flex-1">
                Watch it
              </Link>
              <button onClick={() => setPhase("idle")} className="btn btn-line">
                Draw again
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
