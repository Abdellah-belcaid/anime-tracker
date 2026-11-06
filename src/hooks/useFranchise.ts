import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { buildFranchise, FRANCHISE_TTL_MS } from "../lib/franchise";

/** Ids already being built this session, so revisiting a page doesn't refetch. */
const building = new Map<number, Promise<unknown>>();

function build(animeId: number) {
  let p = building.get(animeId);
  if (!p) {
    p = buildFranchise(animeId).finally(() => setTimeout(() => building.delete(animeId), 60_000));
    building.set(animeId, p);
  }
  return p;
}

/**
 * The franchise an anime belongs to, live from IndexedDB. Builds it from AniList when missing
 * and refreshes it quietly when it's older than a week.
 */
export function useFranchise(animeId: number | undefined) {
  const record = useLiveQuery(
    async () => (animeId == null ? null : ((await db.franchises.where("allIds").equals(animeId).first()) ?? null)),
    [animeId],
  );
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (animeId == null || record === undefined) return; // still reading IndexedDB
    const stale = record && Date.now() - record.builtAt > FRANCHISE_TTL_MS;
    if (record && !stale) return;
    setError(null);
    build(animeId).catch((e) => !record && setError(e instanceof Error ? e.message : "Couldn't load related anime."));
  }, [animeId, record, attempt]);

  const retry = useCallback(() => {
    if (animeId != null) building.delete(animeId);
    setAttempt((a) => a + 1);
  }, [animeId]);

  return {
    franchise: record ?? undefined,
    detached: !!(record && animeId != null && record.excluded.includes(animeId)),
    loading: record === undefined || (record === null && !error),
    error,
    retry,
  };
}
