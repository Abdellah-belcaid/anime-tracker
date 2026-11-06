import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { useLibrary } from "../context/library";
import { buildTaste, type Dismissed } from "../lib/taste";

/** Live taste profile, plus the ids to never recommend again (library, dismissed, franchise sequels). */
export function useTaste() {
  const { list } = useLibrary();
  const dismissedRaw = useLiveQuery(() => db.meta.get("dismissed"), []);
  // Members of franchises you've started: their next seasons belong in "Up next", not in discovery.
  const franchiseIds = useLiveQuery(async () => {
    const ids = list.map((e) => e.id);
    const fs = await db.franchises.where("memberIds").anyOf(ids).toArray();
    return fs.flatMap((f) => f.allIds);
  }, [list]);

  return useMemo(() => {
    let dismissed: Dismissed[] = [];
    try {
      dismissed = JSON.parse(String(dismissedRaw?.value ?? "[]")) as Dismissed[];
    } catch {
      /* corrupt value: treat as empty */
    }
    const exclude = new Set<number>([...list.map((e) => e.id), ...dismissed.map((d) => d.id), ...(franchiseIds ?? [])]);
    return { taste: buildTaste(list, dismissed), exclude, ready: franchiseIds !== undefined };
  }, [list, dismissedRaw, franchiseIds]);
}
