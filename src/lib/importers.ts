import { gql } from "../api/anilist";
import { BY_MAL_QUERY, USER_LIST_QUERY, toAnime, type ByMalData, type UserListData } from "../api/queries";
import { entryFromAnime } from "../db/library";
import type { LibraryEntry } from "../db/db";
import type { WatchStatus } from "./status";

export interface ImportResult {
  entries: LibraryEntry[];
  /** Titles we couldn't match on AniList. */
  missed: number;
}

interface Row {
  status: WatchStatus;
  progress: number;
  score: number | null;
}

function toEntry(a: ReturnType<typeof toAnime>, row: Row): LibraryEntry {
  const e = entryFromAnime(a, row.status);
  const progress = row.status === "completed" && a.episodes ? a.episodes : row.progress;
  return { ...e, progress: a.episodes ? Math.min(progress, a.episodes) : progress, score: row.score };
}

// ── MyAnimeList (Profile → Export → anime list .xml / .xml.gz unzipped) ──

const MAL_STATUS: Record<string, WatchStatus> = {
  watching: "watching",
  completed: "completed",
  "on-hold": "on_hold",
  dropped: "dropped",
  "plan to watch": "planned",
};

export async function importMalXml(xml: string): Promise<ImportResult> {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror") || !doc.querySelector("myanimelist")) {
    throw new Error("That file isn't a MyAnimeList export (.xml).");
  }
  const text = (el: Element, tag: string) => el.querySelector(tag)?.textContent?.trim() ?? "";
  const rows = new Map<number, Row>();
  for (const el of doc.querySelectorAll("anime")) {
    const malId = Number(text(el, "series_animedb_id"));
    const status = MAL_STATUS[text(el, "my_status").toLowerCase()];
    if (!malId || !status) continue;
    const score = Number(text(el, "my_score"));
    rows.set(malId, { status, progress: Number(text(el, "my_watched_episodes")) || 0, score: score || null });
  }

  const ids = [...rows.keys()];
  const entries: LibraryEntry[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const data = await gql<ByMalData>(BY_MAL_QUERY, { ids: ids.slice(i, i + 50) });
    for (const m of data.Page.media) {
      const row = m.idMal != null ? rows.get(m.idMal) : undefined;
      if (row && !m.isAdult) entries.push(toEntry(toAnime(m), row));
    }
  }
  return { entries, missed: ids.length - entries.length };
}

// ── AniList (public profile, by username) ─────────────────────────────

const AL_STATUS: Record<string, WatchStatus> = {
  CURRENT: "watching",
  REPEATING: "watching",
  PLANNING: "planned",
  COMPLETED: "completed",
  PAUSED: "on_hold",
  DROPPED: "dropped",
};

export async function importAniListUser(name: string): Promise<ImportResult> {
  const data = await gql<UserListData>(USER_LIST_QUERY, { name: name.trim() }, { fresh: true });
  if (!data.MediaListCollection) throw new Error("No public anime list found for that username.");
  const entries: LibraryEntry[] = [];
  const seen = new Set<number>();
  let total = 0;
  for (const list of data.MediaListCollection.lists) {
    for (const item of list.entries) {
      total++;
      const status = AL_STATUS[item.status];
      if (!status || item.media.isAdult || seen.has(item.media.id)) continue;
      seen.add(item.media.id);
      entries.push(toEntry(toAnime(item.media), { status, progress: item.progress, score: item.score || null }));
    }
  }
  return { entries, missed: total - entries.length };
}
