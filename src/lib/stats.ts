import type { LibraryEntry, Watch } from "../db/db";

/** Local-time day key, e.g. "2026-11-05". */
export function dayKey(ts: number | Date): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Episodes watched per local day. */
export function episodesByDay(watches: Watch[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const w of watches) out.set(dayKey(w.at), (out.get(dayKey(w.at)) ?? 0) + 1);
  return out;
}

/** Current streak (ending today or yesterday) and best streak of consecutive watching days. */
export function streaks(days: Map<string, number>): { current: number; best: number } {
  if (!days.size) return { current: 0, best: 0 };
  const sorted = [...days.keys()].sort();
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const gap = (Date.parse(sorted[i]) - Date.parse(sorted[i - 1])) / 86_400_000;
    run = Math.round(gap) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }

  let current = 0;
  const cursor = new Date();
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1); // a streak survives until tonight
  while (days.has(dayKey(cursor))) {
    current++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { current, best };
}

/** The latest episode that has aired, if AniList told us. */
export function latestAired(e: LibraryEntry): number | null {
  if (e.nextAiring) return e.nextAiring.episode - 1;
  if (e.airingStatus === "Finished") return e.episodes;
  return null;
}

/** Aired episodes the user hasn't logged yet (only for shows they're watching). */
export function unwatchedCount(e: LibraryEntry): number {
  if (e.status !== "watching") return 0;
  const aired = latestAired(e);
  return aired != null ? Math.max(0, aired - e.progress) : 0;
}

/** Everything the seals, journal and year review need, computed once. */
export interface LibraryStats {
  total: number;
  completed: number;
  episodes: number;
  minutes: number;
  rated: number;
  favourites: number;
  withNotes: number;
  genres: number;
  perfectScores: number;
  oldestCompletedYear: number | null;
  longestCompleted: number;
  currentSeasonWatching: number;
  nightWatches: number;
  streak: { current: number; best: number };
  omikujiDraws: number;
  tiered: number;
  imported: boolean;
}

export function computeStats(
  list: LibraryEntry[],
  watches: Watch[],
  extra: { omikujiDraws: number; season: string; year: number; imported: boolean },
): LibraryStats {
  const completed = list.filter((e) => e.status === "completed");
  return {
    total: list.length,
    completed: completed.length,
    episodes: list.reduce((n, e) => n + e.progress, 0),
    minutes: list.reduce((n, e) => n + e.progress * (e.durationMin ?? 24), 0),
    rated: list.filter((e) => e.score != null).length,
    favourites: list.filter((e) => e.favorite).length,
    withNotes: list.filter((e) => e.notes.trim()).length,
    genres: new Set(list.flatMap((e) => e.genres)).size,
    perfectScores: list.filter((e) => e.score === 10).length,
    oldestCompletedYear: completed.reduce<number | null>(
      (min, e) => (e.year != null && (min == null || e.year < min) ? e.year : min),
      null,
    ),
    longestCompleted: completed.reduce((max, e) => Math.max(max, e.episodes ?? 0), 0),
    currentSeasonWatching: list.filter(
      (e) => e.status === "watching" && e.season === extra.season && e.year === extra.year,
    ).length,
    nightWatches: watches.filter((w) => new Date(w.at).getHours() < 4).length,
    streak: streaks(episodesByDay(watches)),
    omikujiDraws: extra.omikujiDraws,
    tiered: list.filter((e) => e.tier).length,
    imported: extra.imported,
  };
}
