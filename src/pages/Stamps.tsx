import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { STAMPS } from "../lib/stamps";
import { Seal } from "../components/Seal";
import { Kamon } from "../components/Ornaments";

/** 御朱印帳 The seal book: every achievement, earned ones stamped in ink. */
export default function Stamps() {
  const earned = useLiveQuery(() => db.stamps.toArray(), []);
  const at = new Map((earned ?? []).map((s) => [s.id, s.at]));
  const count = STAMPS.filter((s) => at.has(s.id)).length;
  const pct = Math.round((count / STAMPS.length) * 100);

  return (
    <div className="shell py-12">
      <header className="relative animate-fade-up overflow-hidden">
        <Kamon className="pointer-events-none absolute -top-16 -right-16 hidden h-64 w-64 text-line sm:block" />
        <p className="eyebrow">御朱印帳 · Seal book</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Your goshuin</h1>
        <p className="mt-2 max-w-lg text-sm text-mute">
          Pilgrims in Japan collect a red seal at every temple they visit. Here, every milestone on your anime journey
          leaves one in your book.
        </p>
        <div className="mt-6 flex items-center gap-4">
          <p className="font-serif text-4xl tabular-nums">
            {count}
            <span className="text-xl text-mute"> / {STAMPS.length}</span>
          </p>
          <div className="h-1.5 max-w-xs flex-1 overflow-hidden rounded-full bg-paper">
            <div className="h-full rounded-full bg-shu transition-[width] duration-1000" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </header>

      {/* The book: two facing pages on wide screens */}
      <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-[0_30px_70px_-40px_rgb(34_32_28/0.5)] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {STAMPS.map((s, i) => {
          const when = at.get(s.id);
          return (
            <div
              key={s.id}
              className="relative flex animate-fade-up flex-col items-center bg-kinu px-5 py-8 text-center"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <span className="absolute top-3 left-3 font-serif text-[0.65rem] text-mute/60">{i + 1}</span>
              <Seal stamp={s} earned={!!when} />
              <p className={`mt-4 font-serif text-lg ${when ? "" : "text-mute"}`}>{when ? s.title : "Not yet"}</p>
              <p className="mt-1 text-xs leading-relaxed text-mute">{s.hint}</p>
              {when && (
                <p className="mt-3 text-[0.65rem] tracking-[0.2em] text-mute/80 uppercase">
                  {s.reading} ·{" "}
                  {new Date(when).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
