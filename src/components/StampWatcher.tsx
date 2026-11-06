import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { db } from "../db/db";
import { useLibrary } from "../context/library";
import { computeStats } from "../lib/stats";
import { STAMPS, type StampDef } from "../lib/stamps";
import { currentSeason } from "../lib/format";
import { Seal } from "./Seal";

/**
 * Watches the library and awards goshuin seals as soon as they're earned,
 * with a full-screen stamp moment. Seals already earned on the very first run are awarded silently.
 */
/** Awards every seal whose condition holds now. Silent on the very first run (pre-existing progress). */
async function awardStamps(): Promise<{ fresh: StampDef[]; silent: boolean }> {
  return db.transaction("rw", [db.library, db.watches, db.stamps, db.meta], async () => {
    const [list, watches, stamps, meta] = await Promise.all([
      db.library.toArray(),
      db.watches.toArray(),
      db.stamps.toArray(),
      db.meta.toArray(),
    ]);
    const kv = new Map(meta.map((m) => [m.key, m.value]));
    const s = currentSeason();
    const stats = computeStats(list, watches, {
      omikujiDraws: Number(kv.get("omikujiDraws") ?? 0),
      imported: kv.get("imported") === true,
      season: s.key,
      year: s.year,
    });
    const have = new Set(stamps.map((x) => x.id));
    const fresh = STAMPS.filter((d) => !have.has(d.id) && d.earned(stats));
    const silent = kv.get("stampsInit") !== true;
    if (fresh.length) {
      const at = Date.now();
      await db.stamps.bulkPut(fresh.map((d) => ({ id: d.id, at })));
      await db.meta.put({ key: "stampsInit", value: true });
    }
    return { fresh, silent };
  });
}

export default function StampWatcher() {
  const { ready, list } = useLibrary();
  const watches = useLiveQuery(() => db.watches.toArray(), []);
  const stamps = useLiveQuery(() => db.stamps.toArray(), []);
  const meta = useLiveQuery(() => db.meta.toArray(), []);
  const [queue, setQueue] = useState<StampDef[]>([]);
  const busy = useRef(false);

  // The live queries above only tell us *when* to check. The check itself re-reads everything inside one
  // transaction, so it never acts on a stale snapshot (e.g. right after "Clear everything").
  useEffect(() => {
    if (!ready || !watches || !stamps || !meta || busy.current) return;
    busy.current = true;
    awardStamps()
      .then(({ fresh, silent }) => fresh.length && !silent && setQueue((q) => [...q, ...fresh]))
      .catch(() => undefined)
      .finally(() => (busy.current = false));
  }, [ready, list, watches, stamps, meta]);

  // Mark the first run done even when nothing is earned yet, so the next seal is celebrated.
  useEffect(() => {
    if (meta && !meta.some((m) => m.key === "stampsInit") && ready && list.length === 0) {
      void db.meta.put({ key: "stampsInit", value: true });
    }
  }, [meta, ready, list.length]);

  const current = queue[0];
  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 3200);
    return () => clearTimeout(t);
  }, [current]);

  if (!current) return null;
  return (
    <div
      role="status"
      onClick={() => setQueue((q) => q.slice(1))}
      className="fixed inset-0 z-[70] grid animate-fade-in cursor-pointer place-items-center bg-washi/70 backdrop-blur-sm"
    >
      <div key={current.id} className="flex flex-col items-center text-center">
        <p className="eyebrow animate-fade-up">御朱印 · New seal</p>
        <div className="my-6">
          <Seal stamp={current} earned size={150} animate />
        </div>
        <p className="animate-fade-up font-serif text-3xl" style={{ animationDelay: "350ms" }}>
          {current.title}
        </p>
        <p className="mt-1 animate-fade-up text-sm text-mute" style={{ animationDelay: "450ms" }}>
          {current.hint}
        </p>
        <Link
          to="/stamps"
          viewTransition
          className="mt-6 animate-fade-up text-sm text-shu underline-offset-4 hover:underline"
          style={{ animationDelay: "600ms" }}
        >
          Open your seal book
        </Link>
      </div>
    </div>
  );
}
